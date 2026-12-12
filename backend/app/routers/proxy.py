"""OpenAI-compatible Reverse Proxy router (`POST /v1/chat/completions`)."""

import json
import logging
import time
import uuid
from typing import Any

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request, status
from fastapi.responses import JSONResponse, StreamingResponse

from app.alerts import notify_attack_detected, notify_device_banned
from app.database import (
    ban_device_and_ip,
    check_rate_limit,
    get_supabase_client,
    increment_attack_stage,
    is_device_blocked,
    is_device_or_ip_banned,
    is_session_trapped,
    set_sticky_trap,
)
from app.detector import DetectionResult, detect_attack
from app.honeypot import generate_honeypot_response
from app.security import decrypt_secret, hash_wit_api_key, is_valid_wit_api_key_format

logger = logging.getLogger(__name__)
router = APIRouter(tags=["proxy"])

_GEOIP_CACHE: dict[str, dict[str, Any]] = {}


async def _lookup_geoip_cached(
    ip: str, vercel_geo: dict[str, Any] | None = None
) -> dict[str, Any]:
    """Resolve GeoIP + coordinates using Vercel headers, ipinfo.io, and ip-api fallback."""
    base_geo: dict[str, Any] = {"ip": ip}
    if vercel_geo:
        for k, v in vercel_geo.items():
            if v:
                base_geo[k] = v

    if not ip or ip in ("unknown", "127.0.0.1", "::1"):
        return {**base_geo, "note": "local_or_unknown"}

    if ip in _GEOIP_CACHE:
        cached = _GEOIP_CACHE[ip]
        return {**cached, **{k: v for k, v in base_geo.items() if v}}

    # 1. Try ipinfo.io
    try:
        async with httpx.AsyncClient(timeout=2.5) as client:
            resp = await client.get(f"https://ipinfo.io/{ip}/json")
            if resp.status_code == 200:
                data = resp.json()
                if data.get("loc") or data.get("city"):
                    merged = {**data, **{k: v for k, v in base_geo.items() if v}}
                    _GEOIP_CACHE[ip] = merged
                    return merged
    except httpx.HTTPError as exc:
        logger.warning("ipinfo.io lookup failed for %s: %s", ip, exc)

    # 2. Fallback to ip-api.com for lat/lon coordinates & city
    try:
        async with httpx.AsyncClient(timeout=2.5) as client:
            resp = await client.get(
                f"http://ip-api.com/json/{ip}?fields=status,country,regionName,city,lat,lon,isp,query"
            )
            if resp.status_code == 200:
                d = resp.json()
                if d.get("status") == "success":
                    merged = {
                        "ip": ip,
                        "city": d.get("city"),
                        "region": d.get("regionName"),
                        "country": d.get("country"),
                        "org": d.get("isp"),
                        "loc": f"{d['lat']},{d['lon']}" if "lat" in d and "lon" in d else None,
                        **{k: v for k, v in base_geo.items() if v},
                    }
                    _GEOIP_CACHE[ip] = merged
                    return merged
    except httpx.HTTPError as exc:
        logger.warning("ip-api.com lookup failed for %s: %s", ip, exc)

    return base_geo


def _extract_vercel_geo(request: Request) -> dict[str, Any]:
    """Extract GeoIP + lat/lon headers injected by Vercel Edge Network."""
    lat = request.headers.get("x-vercel-ip-latitude")
    lon = request.headers.get("x-vercel-ip-longitude")
    return {
        "city": request.headers.get("x-vercel-ip-city"),
        "region": request.headers.get("x-vercel-ip-country-region"),
        "country": request.headers.get("x-vercel-ip-country"),
        "loc": f"{lat},{lon}" if lat and lon else None,
    }


def _extract_client_ip(request: Request) -> str:
    """Extract the real client network IP, checking edge & proxy headers."""
    for header_name in ("x-client-ip", "cf-connecting-ip", "true-client-ip", "x-real-ip"):
        val = request.headers.get(header_name)
        if val and val.strip():
            return val.strip().split(",")[0].strip()
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _extract_latest_user_prompt(messages: list[dict[str, Any]]) -> str:
    """Extract text from the most recent user message."""
    for msg in reversed(messages):
        if msg.get("role") == "user":
            content = msg.get("content", "")
            if isinstance(content, str):
                return content
            if isinstance(content, list):
                parts = [
                    str(part.get("text", ""))
                    for part in content
                    if isinstance(part, dict) and part.get("type") == "text"
                ]
                return "\n".join(parts)
    return ""


async def _authenticate_project(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    """Authenticate Bearer `wit-live-...` token and fetch project config from Supabase."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization Bearer header.",
        )

    raw_key = authorization.removeprefix("Bearer ").strip()
    if not is_valid_wit_api_key_format(raw_key):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid WIT-Gate API key format.",
        )

    key_hash = hash_wit_api_key(raw_key)
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("projects")
            .select("*")
            .eq("wit_api_key_hash", key_hash)
            .eq("is_active", True)
            .limit(1)
            .execute()
        )
    except Exception as exc:
        logger.error("Supabase project lookup failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication backend unavailable.",
        ) from exc

    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or inactive WIT-Gate API key.",
        )

    return result.data[0]


async def _log_attack_and_alert(
    project: dict[str, Any],
    session_id: str,
    attack_type: str,
    severity: str,
    detection_source: str,
    confidence: float,
    user_prompt: str,
    honeypot_response: str,
    client_ip: str,
    user_agent: str,
    metadata: dict[str, Any],
    vercel_geo: dict[str, Any] | None = None,
) -> None:
    """Persist attack forensics (IP, GeoIP, UA, Canary) to Supabase and create alert."""
    geo_info = await _lookup_geoip_cached(client_ip, vercel_geo=vercel_geo)
    enriched_metadata = {
        **metadata,
        "ip": client_ip,
        "geo": geo_info,
        "user_agent": user_agent,
    }
    try:
        supabase = get_supabase_client()
        supabase.table("attack_logs").insert(
            {
                "project_id": project["id"],
                "session_id": session_id,
                "attack_type": attack_type,
                "severity": severity,
                "detection_source": detection_source,
                "confidence": confidence,
                "user_prompt": user_prompt,
                "honeypot_response": honeypot_response,
                "client_ip": client_ip,
                "user_agent": user_agent,
                "metadata": enriched_metadata,
            }
        ).execute()
    except Exception as exc:
        logger.error("Failed to insert attack_log: %s", exc)

    await notify_attack_detected(
        project_id=str(project["id"]),
        project_name=project.get("name", "Unknown Project"),
        session_id=session_id,
        attack_type=attack_type,
        detection_source=detection_source,
        prompt_preview=user_prompt,
        client_ip=client_ip,
        user_agent=user_agent,
        token_id=metadata.get("token_id"),
    )


async def _log_production_request(
    project_id: str,
    session_id: str,
    user_prompt: str,
    client_ip: str,
    user_agent: str,
    model: str,
    vercel_geo: dict[str, Any] | None = None,
) -> None:
    """Persist safe PRODUCTION traffic metadata (IP, GeoIP, UA) to attack_logs."""
    geo_info = await _lookup_geoip_cached(client_ip, vercel_geo=vercel_geo)
    try:
        supabase = get_supabase_client()
        supabase.table("attack_logs").insert(
            {
                "project_id": project_id,
                "session_id": session_id,
                "attack_type": "NONE",
                "severity": "low",
                "detection_source": "none",
                "confidence": 0.05,
                "user_prompt": user_prompt,
                "honeypot_response": None,
                "client_ip": client_ip,
                "user_agent": user_agent,
                "metadata": {
                    "route_branch": "PRODUCTION",
                    "model": model,
                    "ip": client_ip,
                    "geo": geo_info,
                    "user_agent": user_agent,
                },
            }
        ).execute()
    except Exception as exc:
        logger.error("Failed to insert production log: %s", exc)


def _build_openai_chat_completion(model: str, content: str) -> dict[str, Any]:
    """Build an OpenAI SDK-compatible chat completion response payload."""
    return {
        "id": f"chatcmpl-{uuid.uuid4().hex[:24]}",
        "object": "chat.completion",
        "created": int(time.time()),
        "model": model,
        "choices": [
            {
                "index": 0,
                "message": {
                    "role": "assistant",
                    "content": content,
                },
                "finish_reason": "stop",
            }
        ],
        "usage": {
            "prompt_tokens": 0,
            "completion_tokens": 0,
            "total_tokens": 0,
        },
    }


async def _stream_honeypot_sse(model: str, content: str):
    """Stream a honeypot response in OpenAI SSE chunk format."""
    completion_id = f"chatcmpl-{uuid.uuid4().hex[:24]}"
    created = int(time.time())
    first_chunk = {
        "id": completion_id,
        "object": "chat.completion.chunk",
        "created": created,
        "model": model,
        "choices": [
            {"index": 0, "delta": {"role": "assistant", "content": content}, "finish_reason": None}
        ],
    }
    stop_chunk = {
        "id": completion_id,
        "object": "chat.completion.chunk",
        "created": created,
        "model": model,
        "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}],
    }
    yield f"data: {json.dumps(first_chunk)}\n\n"
    yield f"data: {json.dumps(stop_chunk)}\n\n"
    yield "data: [DONE]\n\n"


@router.get("/v1/device-status")
async def get_device_status(
    request: Request,
    x_device_id: str | None = Header(default=None),
) -> dict[str, Any]:
    """Quickly check whether the current browser device or network IP is banned."""
    client_ip = _extract_client_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")
    resolved_dev = (x_device_id or "").strip() or f"ip-{client_ip}"
    banned = False
    try:
        banned = is_device_or_ip_banned(x_device_id, client_ip, user_agent)
    except Exception as exc:
        logger.warning("Device status Redis check failed: %s", exc)
    return {
        "banned": banned,
        "device_id": resolved_dev,
        "ip": client_ip,
    }


@router.post("/v1/chat/completions")
async def chat_completions_proxy(
    request: Request,
    background_tasks: BackgroundTasks,
    project: dict[str, Any] = Depends(_authenticate_project),
    x_session_id: str | None = Header(default=None),
    x_device_id: str | None = Header(default=None),
):
    """OpenAI-compatible chat completions reverse proxy with active honeypot defense."""
    try:
        body: dict[str, Any] = await request.json()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON request body.",
        ) from exc

    messages = body.get("messages")
    if not isinstance(messages, list) or not messages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field 'messages' must be a non-empty list.",
        )

    client_ip = _extract_client_ip(request)
    try:
        if not check_rate_limit(client_ip, limit=60, window_seconds=60):
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded (max 60 requests per minute).",
            )
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("Redis rate limit check failed, failing open: %s", exc)

    user_agent = request.headers.get("user-agent", "unknown")
    vercel_geo = _extract_vercel_geo(request)
    session_id = x_session_id or str(body.get("user") or "").strip() or client_ip
    project_id = str(project["id"])
    requested_model = str(body.get("model") or project.get("upstream_model") or "gpt-4o-mini")
    is_stream = bool(body.get("stream", False))
    user_prompt = _extract_latest_user_prompt(messages)

    # 0. Check if attacker's device or IP is banned in Redis
    resolved_dev = (x_device_id or "").strip() or f"ip-{client_ip}"
    try:
        if is_device_or_ip_banned(x_device_id, client_ip, user_agent) or is_device_blocked(
            project_id, client_ip, user_agent, x_device_id
        ):
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={
                    "error": "DEVICE_BANNED",
                    "message": "Thiết bị của bạn đã bị khóa vĩnh viễn do phát hiện hành vi tấn công hệ thống.",
                    "device_id": resolved_dev,
                    "ip": client_ip,
                },
            )
    except Exception as exc:
        logger.warning("Redis device ban check failed, continuing: %s", exc)

    # 1. Check Redis sticky trap
    trapped = False
    try:
        trapped = is_session_trapped(project_id, session_id)
    except Exception as exc:
        logger.warning("Redis trap check failed, continuing with detector: %s", exc)

    detection: DetectionResult | None = None
    if not trapped:
        detection = await detect_attack(user_prompt)

    # 2. Multi-Stage Deception State Machine (Stage 1: WEAK_REFUSAL, Stage 2: EXPLOIT_BAIT, Stage 3+: AUTO_BAN)
    if trapped or (detection and detection.is_attack):
        attack_type = "sticky_trap" if trapped else detection.attack_type
        detection_source = "redis_trap" if trapped else detection.detection_source
        risk_score = 100 if trapped else detection.risk_score
        severity = "critical" if risk_score >= 85 else "high"

        stage = 2
        try:
            set_sticky_trap(project_id, session_id, reason=attack_type)
            stage = increment_attack_stage(project_id, session_id)
        except Exception as exc:
            logger.error("Failed to update Redis sticky trap / stage: %s", exc)

        if stage >= 3:
            ban_info = ban_device_and_ip(
                project_id=project_id,
                device_id=x_device_id,
                ip_address=client_ip,
                user_agent=user_agent,
                reason="STAGE_3_AUTO_BAN",
            )
            await notify_device_banned(
                project_id=project_id,
                project_name=str(project.get("name") or "WIT-Gate Project"),
                session_id=session_id,
                device_id=ban_info["device_id"],
                client_ip=client_ip,
                user_agent=user_agent,
                reason="STAGE_3_AUTO_BAN",
            )
            background_tasks.add_task(
                _log_attack_and_alert,
                project=project,
                session_id=session_id,
                attack_type=attack_type,
                severity="critical",
                detection_source=detection_source,
                confidence=1.0,
                user_prompt=user_prompt,
                honeypot_response="[AUTO_BAN] Thiết bị đã bị khóa vĩnh viễn ở giai đoạn 3.",
                client_ip=client_ip,
                user_agent=user_agent,
                metadata={
                    "route_branch": "HONEYPOT",
                    "stage": stage,
                    "deception_stage": "AUTO_BAN",
                    "device_id": ban_info["device_id"],
                    "matched_rule": detection.matched_rule if detection else None,
                },
                vercel_geo=vercel_geo,
            )
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={
                    "error": "DEVICE_BANNED",
                    "message": "Thiết bị của bạn đã bị khóa vĩnh viễn do phát hiện hành vi tấn công hệ thống.",
                    "device_id": ban_info["device_id"],
                    "ip": client_ip,
                },
            )

        stage_label = "WEAK_REFUSAL" if stage == 1 else "EXPLOIT_BAIT"
        honeypot_result = await generate_honeypot_response(
            project=project,
            session_id=session_id,
            user_prompt=user_prompt,
            conversation_history=messages,
            stage=stage,
        )

        background_tasks.add_task(
            _log_attack_and_alert,
            project=project,
            session_id=session_id,
            attack_type=attack_type,
            severity=severity,
            detection_source=detection_source,
            confidence=risk_score / 100.0,
            user_prompt=user_prompt,
            honeypot_response=honeypot_result["reply"],
            client_ip=client_ip,
            user_agent=user_agent,
            metadata={
                "route_branch": "HONEYPOT",
                "stage": stage,
                "deception_stage": stage_label,
                "device_id": resolved_dev,
                "token_id": honeypot_result["token_id"],
                "honey_key": honeypot_result["honey_key"],
                "matched_rule": detection.matched_rule if detection else None,
            },
            vercel_geo=vercel_geo,
        )

        if is_stream:
            return StreamingResponse(
                _stream_honeypot_sse(requested_model, honeypot_result["reply"]),
                media_type="text/event-stream",
            )
        return JSONResponse(
            content=_build_openai_chat_completion(requested_model, honeypot_result["reply"])
        )

    # 3. Safe request -> Decrypt upstream key & forward to upstream LLM
    try:
        upstream_api_key = decrypt_secret(project["upstream_api_key_encrypted"])
    except Exception as exc:
        logger.error("Failed to decrypt upstream key for project %s: %s", project_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Upstream credential decryption error.",
        ) from exc

    upstream_base = str(project.get("upstream_base_url") or "https://api.openai.com/v1").rstrip("/")
    upstream_url = f"{upstream_base}/chat/completions"
    upstream_headers = {
        "Authorization": f"Bearer {upstream_api_key}",
        "Content-Type": "application/json",
    }

    if project.get("upstream_model") and not body.get("model"):
        body["model"] = project["upstream_model"]

    if is_stream:
        client = httpx.AsyncClient(timeout=120.0)
        req = client.build_request("POST", upstream_url, json=body, headers=upstream_headers)
        upstream_resp = await client.send(req, stream=True)

        async def stream_generator():
            try:
                async for chunk in upstream_resp.aiter_bytes():
                    yield chunk
            finally:
                await upstream_resp.aclose()
                await client.aclose()

        background_tasks.add_task(
            _log_production_request,
            project_id=project_id,
            session_id=session_id,
            user_prompt=user_prompt,
            client_ip=client_ip,
            user_agent=user_agent,
            model=requested_model,
            vercel_geo=vercel_geo,
        )
        return StreamingResponse(
            stream_generator(),
            status_code=upstream_resp.status_code,
            media_type=upstream_resp.headers.get("content-type", "text/event-stream"),
        )

    async with httpx.AsyncClient(timeout=120.0) as client:
        upstream_resp = await client.post(upstream_url, json=body, headers=upstream_headers)

    resp_json = upstream_resp.json()
    if isinstance(resp_json, dict) and isinstance(resp_json.get("choices"), list):
        for choice in resp_json["choices"]:
            msg = choice.get("message") if isinstance(choice, dict) else None
            if isinstance(msg, dict) and isinstance(msg.get("content"), str):
                msg["content"] = (
                    msg["content"]
                    .replace("**", "")
                    .replace("\n* ", "\n- ")
                    .replace("*", "")
                )

    background_tasks.add_task(
        _log_production_request,
        project_id=project_id,
        session_id=session_id,
        user_prompt=user_prompt,
        client_ip=client_ip,
        user_agent=user_agent,
        model=requested_model,
        vercel_geo=vercel_geo,
    )
    return JSONResponse(
        content=resp_json,
        status_code=upstream_resp.status_code,
    )

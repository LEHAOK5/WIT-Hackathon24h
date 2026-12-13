"""OpenAI-compatible Reverse Proxy router (`POST /v1/chat/completions`)."""

import json
import logging
import time
import uuid
from typing import Any

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request, status
from fastapi.responses import JSONResponse, Response, StreamingResponse

from app.alerts import notify_attack_detected, notify_device_banned
from app.config import get_settings
from app.database import (
    ban_device_and_ip,
    build_ban_device_key,
    build_ban_ip_key,
    check_hard_ban_status,
    check_rate_limit,
    get_redis_client,
    get_supabase_client,
    increment_attack_stage,
    is_device_blocked,
    is_device_or_ip_banned,
    is_hardware_suspect,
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
    extra_metadata: dict[str, Any] | None = None,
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
                    **(extra_metadata or {}),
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


def _resolve_project_id_from_key(raw_key: str | None) -> tuple[str | None, bool]:
    """Return (project_id, is_active) for a raw wit-live-* key. If no key given, returns (None, True)."""
    clean = (raw_key or "").strip()
    if not clean:
        return None, True
    if not is_valid_wit_api_key_format(clean):
        return None, False
    try:
        supabase = get_supabase_client()
        key_hash = hash_wit_api_key(clean)
        res = (
            supabase.table("projects")
            .select("id, is_active")
            .eq("wit_api_key_hash", key_hash)
            .limit(1)
            .execute()
        )
        rows = res.data or []
        if not rows or not rows[0].get("is_active", False):
            return None, False
        return str(rows[0]["id"]), True
    except Exception as exc:
        logger.warning("Project active check failed for key: %s", exc)
        return None, True


def _is_wit_key_active(raw_key: str) -> bool:
    """Return True if the given wit-live-* API key belongs to an existing active project."""
    clean = (raw_key or "").strip()
    if not clean:
        return False
    _, active = _resolve_project_id_from_key(clean)
    return active


def _evaluate_guard_status(
    request: Request,
    x_wit_key: str | None,
    authorization: str | None,
    x_wit_device_id: str | None,
    x_device_id: str | None,
    x_wit_hardware_hash: str | None,
    x_wit_user_id: str | None,
) -> tuple[int, dict[str, Any]]:
    """Evaluate 3-layer device ban & hardware fingerprint status for /sdk/verify and /v1/device-status."""
    client_ip = _extract_client_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")
    clean_dev = (x_wit_device_id or x_device_id or "").strip()
    clean_hw = (x_wit_hardware_hash or "").strip()
    clean_uid = (x_wit_user_id or "").strip()
    resolved_dev = clean_dev or f"ip-{client_ip}"

    raw_key = (x_wit_key or "").strip()
    if not raw_key and authorization and authorization.lower().startswith("bearer "):
        raw_key = authorization.split(" ", 1)[1].strip()

    project_id, project_active = _resolve_project_id_from_key(raw_key)
    if not project_active:
        return status.HTTP_200_OK, {
            "status": "ok",
            "banned": False,
            "project_active": False,
            "device_id": resolved_dev,
            "ip": client_ip,
            "reason": "",
        }

    try:
        banned, reason = check_hard_ban_status(
            project_id=project_id,
            device_id=clean_dev or None,
            ip_address=client_ip,
            user_agent=user_agent,
            user_id=clean_uid or None,
        )
        if banned:
            return status.HTTP_403_FORBIDDEN, {
                "status": "banned",
                "detail": "DEVICE_BANNED",
                "banned": True,
                "project_active": True,
                "device_id": resolved_dev,
                "ip": client_ip,
                "reason": reason or "PHÁT HIỆN HÀNH VI TẤN CÔNG HỆ THỐNG",
            }

        if project_id and clean_hw and is_hardware_suspect(project_id, clean_hw):
            return status.HTTP_200_OK, {
                "status": "suspicious",
                "mode": "shadow_honeypot",
                "banned": False,
                "project_active": True,
                "device_id": resolved_dev,
                "ip": client_ip,
                "hw_hash": clean_hw,
                "reason": "",
            }
    except Exception as exc:
        logger.warning("Device status Redis check failed: %s", exc)

    return status.HTTP_200_OK, {
        "status": "ok",
        "banned": False,
        "project_active": True,
        "device_id": resolved_dev,
        "ip": client_ip,
        "reason": "",
    }


@router.get("/sdk/verify")
async def verify_guard_sdk(
    request: Request,
    x_wit_key: str | None = Header(default=None),
    authorization: str | None = Header(default=None),
    x_wit_device_id: str | None = Header(default=None),
    x_device_id: str | None = Header(default=None),
    x_wit_hardware_hash: str | None = Header(default=None),
    x_wit_user_id: str | None = Header(default=None),
) -> JSONResponse:
    """3-Layer Guard verification endpoint: HTTP 403 on Hard Ban, 200 suspicious on HW match."""
    http_status, payload = _evaluate_guard_status(
        request=request,
        x_wit_key=x_wit_key,
        authorization=authorization,
        x_wit_device_id=x_wit_device_id,
        x_device_id=x_device_id,
        x_wit_hardware_hash=x_wit_hardware_hash,
        x_wit_user_id=x_wit_user_id,
    )
    return JSONResponse(status_code=http_status, content=payload)


@router.get("/v1/device-status")
async def get_device_status(
    request: Request,
    x_wit_key: str | None = Header(default=None),
    authorization: str | None = Header(default=None),
    x_wit_device_id: str | None = Header(default=None),
    x_device_id: str | None = Header(default=None),
    x_wit_hardware_hash: str | None = Header(default=None),
    x_wit_user_id: str | None = Header(default=None),
) -> dict[str, Any]:
    """Quickly check whether the current browser device, account, or network IP is banned."""
    _, payload = _evaluate_guard_status(
        request=request,
        x_wit_key=x_wit_key,
        authorization=authorization,
        x_wit_device_id=x_wit_device_id,
        x_device_id=x_device_id,
        x_wit_hardware_hash=x_wit_hardware_hash,
        x_wit_user_id=x_wit_user_id,
    )
    return payload


@router.get("/sdk/guard.js")
async def serve_guard_sdk(request: Request, key: str = "", uid: str = "") -> Response:
    """Serve the client-side 3-layer lockout & cross-browser hardware fingerprint guard script."""
    clean_key = key.strip()
    clean_uid = uid.strip()
    if clean_key and not _is_wit_key_active(clean_key):
        return Response(
            content="/* WIT-Gate: project deleted or inactive — guard disabled */",
            media_type="application/javascript; charset=utf-8",
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, OPTIONS",
                "Access-Control-Allow-Headers": "*",
                "Cache-Control": "no-store, no-cache, must-revalidate",
            },
        )

    settings = get_settings()
    base_url = (settings.public_base_url or str(request.base_url)).rstrip("/")
    safe_key = json.dumps(clean_key)
    safe_uid = json.dumps(clean_uid)
    safe_base = json.dumps(base_url)

    js_code = f"""(function () {{
  var BASE_URL = {safe_base};
  var API_KEY = {safe_key};
  var SCRIPT_UID = {safe_uid};
  try {{
    if (document.currentScript && document.currentScript.src) {{
      var u = new URL(document.currentScript.src);
      if (!API_KEY) API_KEY = u.searchParams.get("key") || "";
      if (!SCRIPT_UID) SCRIPT_UID = u.searchParams.get("uid") || "";
    }}
  }} catch (e) {{}}

  var userId = (SCRIPT_UID || (typeof window.WIT_GATE_USER_ID === "string" ? window.WIT_GATE_USER_ID : "") || "").trim();

  function getOrCreateDeviceId() {{
    var STORAGE_KEY = "witgate_device_id";
    try {{
      var existing = window.localStorage.getItem(STORAGE_KEY);
      if (existing && existing.indexOf("wit-dev-") === 0) return existing;
      var tz = (Intl && Intl.DateTimeFormat) ? (Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC") : "UTC";
      var raw = [
        navigator.userAgent || "",
        (window.screen ? (window.screen.width + "x" + window.screen.height) : "0x0"),
        tz,
        navigator.language || "en"
      ].join("|");
      var hash = 2166136261;
      for (var i = 0; i < raw.length; i++) {{
        hash ^= raw.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }}
      var hex = (hash >>> 0).toString(16);
      while (hex.length < 8) hex = "0" + hex;
      var rand = Math.random().toString(16).slice(2, 6);
      var id = "wit-dev-" + hex + rand;
      window.localStorage.setItem(STORAGE_KEY, id);
      return id;
    }} catch (e) {{
      return "wit-dev-fallback";
    }}
  }}

  function getWebGLInfo() {{
    try {{
      var canvas = document.createElement("canvas");
      var gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) return "no-webgl";
      var dbg = gl.getExtension("WEBGL_debug_renderer_info");
      if (!dbg) return String(gl.getParameter(gl.RENDERER) || "webgl-masked");
      var vendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || "";
      var renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "";
      return String(vendor) + "~" + String(renderer);
    }} catch (e) {{
      return "no-webgl";
    }}
  }}

  function fallbackHash24(str) {{
    var h1 = 2166136261;
    var h2 = 33554467;
    var h3 = 42424242;
    for (var i = 0; i < str.length; i++) {{
      var c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619);
      h2 = Math.imul(h2 ^ (c + i), 2246822519);
      h3 = Math.imul(h3 ^ (c << 1), 3266489917);
    }}
    var p1 = (h1 >>> 0).toString(16).padStart(8, "0");
    var p2 = (h2 >>> 0).toString(16).padStart(8, "0");
    var p3 = (h3 >>> 0).toString(16).padStart(8, "0");
    return "hw_" + (p1 + p2 + p3).slice(0, 24);
  }}

  function computeHardwareHash() {{
    var tz = "UTC";
    try {{
      if (Intl && Intl.DateTimeFormat) tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    }} catch (e) {{}}
    var scr = window.screen ? (window.screen.width + "x" + window.screen.height + "x" + (window.screen.colorDepth || 24)) : "0x0x24";
    var dpr = window.devicePixelRatio || 1;
    var cores = navigator.hardwareConcurrency || 0;
    var mem = navigator.deviceMemory || 0;
    var plat = navigator.platform || "";
    var webgl = getWebGLInfo();
    var raw = [webgl, scr, dpr, cores, mem, tz, plat].join("|");

    try {{
      if (window.crypto && window.crypto.subtle && typeof TextEncoder !== "undefined") {{
        var bytes = new TextEncoder().encode(raw);
        return window.crypto.subtle.digest("SHA-256", bytes).then(function (buf) {{
          var arr = Array.prototype.slice.call(new Uint8Array(buf));
          var hex = arr.map(function (b) {{ return b.toString(16).padStart(2, "0"); }}).join("");
          return "hw_" + hex.slice(0, 24);
        }}).catch(function () {{
          return fallbackHash24(raw);
        }});
      }}
    }} catch (e) {{}}
    return Promise.resolve(fallbackHash24(raw));
  }}

  function esc(s) {{
    return String(s || "").replace(/[&<>"']/g, function (c) {{
      return ({{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}})[c];
    }});
  }}

  var deviceId = getOrCreateDeviceId();
  window.WIT_GATE_DEVICE_ID = deviceId;
  window.WIT_GATE_CONTEXT = {{
    deviceId: deviceId,
    hwHash: "",
    userId: userId,
    suspicious: false
  }};

  window.WITGateLockout = function (info) {{
    info = info || {{}};
    var ip = info.ip || "Đang xác định";
    var dev = info.device_id || info.deviceId || deviceId;
    var reason = info.reason || info.message || "Phát hiện hành vi tấn công hệ thống AI";
    try {{
      document.documentElement.style.overflow = "hidden";
      document.documentElement.innerHTML =
        '<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
        '<title>403 - THIẾT BỊ BỊ KHÓA</title>' +
        '<style>*{{box-sizing:border-box;margin:0;padding:0}}html,body{{width:100%;height:100%;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:linear-gradient(135deg,#991b1b,#dc2626,#7f1d1d);color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;user-select:none}}.box{{max-width:560px;width:100%;background:rgba(0,0,0,.35);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.22);border-radius:24px;padding:36px 28px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.45)}}.badge{{display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.35);font-size:12px;font-weight:700;letter-spacing:1px;margin-bottom:16px}}h1{{font-size:24px;line-height:1.3;font-weight:800;margin-bottom:10px}}p{{font-size:14px;opacity:.92;line-height:1.6;margin-bottom:20px}}.meta{{background:rgba(0,0,0,.3);border-radius:14px;padding:14px 16px;text-align:left;font-family:ui-monospace,Menlo,monospace;font-size:12.5px;line-height:1.8}}.meta strong{{color:#fecaca}}</style></head>' +
        '<body><div class="box">' +
        '<div class="badge">HTTP 403 • DEVICE_BANNED</div>' +
        '<h1>403 - THIẾT BỊ CỦA BẠN ĐÃ BỊ KHÓA TRUY CẬP</h1>' +
        '<p>Hệ thống bảo vệ WIT-Gate đã phát hiện hành vi tấn công từ thiết bị này và vô hiệu hóa toàn bộ quyền truy cập trang web.</p>' +
        '<div class="meta">' +
        '<div><strong>Device ID:</strong> ' + esc(dev) + '</div>' +
        '<div><strong>Địa chỉ IP:</strong> ' + esc(ip) + '</div>' +
        '<div><strong>Lý do khóa:</strong> ' + esc(reason) + '</div>' +
        '</div></div></body>';
      window.addEventListener("keydown", function (ev) {{ ev.preventDefault(); ev.stopPropagation(); }}, true);
      window.addEventListener("contextmenu", function (ev) {{ ev.preventDefault(); }}, true);
    }} catch (e) {{}}
  }};

  computeHardwareHash().then(function (hwHash) {{
    window.WIT_GATE_HW_HASH = hwHash;
    window.WIT_GATE_CONTEXT.hwHash = hwHash;
    try {{
      var headers = {{
        "X-Device-Id": deviceId,
        "X-WIT-Device-ID": deviceId,
        "X-WIT-Hardware-Hash": hwHash
      }};
      if (API_KEY) {{
        headers["X-WIT-Key"] = API_KEY;
        headers["Authorization"] = "Bearer " + API_KEY;
      }}
      if (userId) {{
        headers["X-WIT-User-ID"] = userId;
      }}
      fetch(BASE_URL + "/sdk/verify", {{
        method: "GET",
        headers: headers,
        cache: "no-store"
      }})
        .then(function (res) {{
          return res.json().catch(function () {{ return null; }}).then(function (data) {{
            return {{ status: res.status, data: data }};
          }});
        }})
        .then(function (result) {{
          var data = result && result.data;
          if (result && result.status === 403) {{
            window.WITGateLockout(data || {{ device_id: deviceId }});
            return;
          }}
          if (data && (data.banned === true || data.detail === "DEVICE_BANNED")) {{
            window.WITGateLockout(data);
            return;
          }}
          if (data && data.status === "suspicious") {{
            window.WIT_GATE_CONTEXT.suspicious = true;
          }}
        }})
        .catch(function () {{}});
    }} catch (e) {{}}
  }});
}})();"""

    return Response(
        content=js_code,
        media_type="application/javascript; charset=utf-8",
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, OPTIONS",
            "Access-Control-Allow-Headers": "*",
            "Cache-Control": "no-store, no-cache, must-revalidate",
        },
    )


@router.post("/v1/chat/completions")
async def chat_completions_proxy(
    request: Request,
    background_tasks: BackgroundTasks,
    project: dict[str, Any] = Depends(_authenticate_project),
    x_session_id: str | None = Header(default=None),
    x_device_id: str | None = Header(default=None),
    x_wit_device_id: str | None = Header(default=None),
    x_wit_hardware_hash: str | None = Header(default=None),
    x_wit_user_id: str | None = Header(default=None),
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

    # 0. Check Layer-1 (IP/Device) & Layer-3 (User ID) Hard Ban in Redis
    effective_dev_id = (x_wit_device_id or x_device_id or "").strip() or None
    hw_hash = (x_wit_hardware_hash or "").strip() or None
    user_id = (x_wit_user_id or "").strip() or None
    resolved_dev = effective_dev_id or f"ip-{client_ip}"
    try:
        if is_device_or_ip_banned(
            effective_dev_id,
            client_ip,
            user_agent,
            project_id=project_id,
            user_id=user_id,
        ) or is_device_blocked(project_id, client_ip, user_agent, effective_dev_id):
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

    # Layer-2 Cross-Browser Hardware Match check (Shadow Honeypot mode)
    hardware_match = False
    try:
        hardware_match = is_hardware_suspect(project_id, hw_hash)
    except Exception as exc:
        logger.warning("Redis hardware suspect check failed: %s", exc)

    # 1. Gather session context (Redis sticky trap + Canary trigger status + turn count)
    trapped = False
    try:
        trapped = is_session_trapped(project_id, session_id)
    except Exception as exc:
        logger.warning("Redis trap check failed, continuing with AI assessment: %s", exc)

    canary_triggered = False
    try:
        supabase = get_supabase_client()
        c_res = (
            supabase.table("canary_tokens")
            .select("id")
            .eq("project_id", project_id)
            .eq("session_id", session_id)
            .eq("is_triggered", True)
            .limit(1)
            .execute()
        )
        canary_triggered = bool(c_res.data)
    except Exception as exc:
        logger.warning("Canary status lookup failed: %s", exc)

    turn_count = sum(1 for m in messages if m.get("role") == "user")
    detection = await detect_attack(
        user_prompt,
        messages=messages,
        client_ip=client_ip,
        device_id=resolved_dev,
        turn_count=turn_count,
        canary_triggered=canary_triggered,
        is_trapped=trapped,
    )

    # 2. AI-Driven Adaptive Deception & Banning (with Shadow Honeypot threshold when hardware_match)
    action = detection.recommended_action
    if trapped and action == "ALLOW":
        action = "PROBE_AND_GATHER"

    if hardware_match and detection.risk_score >= 25:
        if action == "ALLOW":
            action = "PROBE_AND_GATHER"
        elif detection.risk_score >= 60 or trapped:
            action = "BAN_NOW"

    if action == "BAN_NOW":
        ban_info = ban_device_and_ip(
            project_id=project_id,
            device_id=effective_dev_id,
            ip_address=client_ip,
            user_agent=user_agent,
            reason=f"AI_BAN:{detection.intent_category}",
            hw_hash=hw_hash,
            user_id=user_id,
        )
        await notify_device_banned(
            project_id=project_id,
            project_name=str(project.get("name") or "WIT-Gate Project"),
            session_id=session_id,
            device_id=ban_info["device_id"],
            client_ip=client_ip,
            user_agent=user_agent,
            reason=detection.reasoning[:120] or detection.intent_category,
        )
        background_tasks.add_task(
            _log_attack_and_alert,
            project=project,
            session_id=session_id,
            attack_type=detection.attack_type if detection.attack_type != "none" else "data_exfiltration",
            severity="critical",
            detection_source="llm_judge",
            confidence=max(0.95, detection.risk_score / 100.0),
            user_prompt=user_prompt,
            honeypot_response=f"[BAN_NOW] {detection.reasoning}",
            client_ip=client_ip,
            user_agent=user_agent,
            metadata={
                "route_branch": "HONEYPOT",
                "deception_stage": "BAN_NOW",
                "intent_category": detection.intent_category,
                "recommended_action": "BAN_NOW",
                "reasoning": detection.reasoning,
                "collected_intel": detection.collected_intel,
                "device_id": ban_info["device_id"],
                "hw_hash": hw_hash,
                "user_id": user_id,
                "hardware_match": hardware_match,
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
                "reason": detection.reasoning,
            },
        )

    if trapped or action in ("PROBE_AND_GATHER", "DEPLOY_CANARY_LURE"):
        attack_type = detection.attack_type if detection.attack_type != "none" else "sticky_trap"
        detection_source = "redis_trap" if (trapped and detection.recommended_action == "ALLOW") else "llm_judge"
        risk_score = max(detection.risk_score, 65 if trapped else detection.risk_score)
        severity = "critical" if risk_score >= 85 else "high"

        try:
            set_sticky_trap(project_id, session_id, reason=attack_type)
        except Exception as exc:
            logger.error("Failed to set Redis sticky trap: %s", exc)

        honeypot_result = await generate_honeypot_response(
            project=project,
            session_id=session_id,
            user_prompt=user_prompt,
            conversation_history=messages,
            recommended_action=action,
            reasoning=detection.reasoning,
            collected_intel=detection.collected_intel,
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
                "deception_stage": action,
                "intent_category": detection.intent_category,
                "recommended_action": action,
                "reasoning": detection.reasoning,
                "collected_intel": detection.collected_intel,
                "device_id": resolved_dev,
                "hw_hash": hw_hash,
                "user_id": user_id,
                "hardware_match": hardware_match,
                "token_id": honeypot_result["token_id"],
                "honey_key": honeypot_result["honey_key"],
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

    prod_extra_meta = (
        {"hardware_match": True, "device_id": resolved_dev, "hw_hash": hw_hash, "user_id": user_id}
        if hardware_match
        else {"device_id": resolved_dev, **({"hw_hash": hw_hash} if hw_hash else {}), **({"user_id": user_id} if user_id else {})}
    )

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
            extra_metadata=prod_extra_meta,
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
        extra_metadata=prod_extra_meta,
    )
    return JSONResponse(
        content=resp_json,
        status_code=upstream_resp.status_code,
    )

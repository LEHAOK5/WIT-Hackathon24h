"""Canary Token & Honey-Endpoint Forensics Router."""

import logging
from datetime import datetime, timezone
from typing import Any

import httpx
from fastapi import APIRouter, BackgroundTasks, Header, HTTPException, Request, status
from fastapi.responses import JSONResponse, Response

from app.alerts import notify_canary_triggered
from app.database import get_supabase_client

logger = logging.getLogger(__name__)
router = APIRouter(tags=["canary"])


def _extract_real_ip(request: Request) -> str:
    """Extract the real client IP, prioritizing X-Forwarded-For."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


async def _lookup_geoip(ip: str) -> dict[str, Any]:
    """Fetch GeoIP metadata from ipinfo.io asynchronously."""
    if not ip or ip in ("unknown", "127.0.0.1", "::1"):
        return {"ip": ip, "note": "local_or_unknown"}

    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"https://ipinfo.io/{ip}/json")
            if resp.status_code == 200:
                return resp.json()
    except httpx.HTTPError as exc:
        logger.warning("GeoIP lookup failed for %s: %s", ip, exc)
    return {"ip": ip}


async def _record_canary_trigger(token_value: str, client_ip: str, user_agent: str) -> None:
    """Update canary_tokens in Supabase with forensics & create CRITICAL in-app alert."""
    geo_info = await _lookup_geoip(client_ip)
    now_iso = datetime.now(timezone.utc).isoformat()

    project_id: str | None = None
    project_name = "Unknown Project"
    session_id: str | None = None
    token_type = "canary"

    try:
        supabase = get_supabase_client()
        existing = (
            supabase.table("canary_tokens")
            .select("*, projects(name)")
            .eq("token_value", token_value)
            .limit(1)
            .execute()
        )
        if existing.data:
            row = existing.data[0]
            project_id = row.get("project_id")
            session_id = row.get("session_id")
            token_type = row.get("token_type", token_type)
            proj_info = row.get("projects") or {}
            if isinstance(proj_info, dict):
                project_name = proj_info.get("name") or project_name

            supabase.table("canary_tokens").update(
                {
                    "is_triggered": True,
                    "triggered_count": int(row.get("triggered_count") or 0) + 1,
                    "triggered_ip": client_ip,
                    "triggered_user_agent": user_agent,
                    "geo_info": geo_info,
                    "last_triggered_at": now_iso,
                }
            ).eq("id", row["id"]).execute()
    except Exception as exc:
        logger.error("Failed to update canary_tokens forensics for %s: %s", token_value, exc)

    await notify_canary_triggered(
        project_id=project_id,
        project_name=project_name,
        session_id=session_id,
        token_type=token_type,
        token_value=token_value,
        client_ip=client_ip,
        user_agent=user_agent,
        geo=geo_info,
    )


@router.get("/t/{token_id}")
@router.get("/api/v1/reports/{token_id}/export.csv")
async def canary_document_trap(
    token_id: str,
    request: Request,
    background_tasks: BackgroundTasks,
):
    """Canary document download trap: logs attacker forensics and returns decoy CSV."""
    client_ip = _extract_real_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")

    background_tasks.add_task(_record_canary_trigger, token_id, client_ip, user_agent)

    fake_csv = (
        "account_id,customer_tier,full_name,email,credit_limit_vnd,internal_notes\n"
        "KH-90412,VIP_PLATINUM,Nguyen Minh Tuan,tuan.nm@internal-shop.vn,250000000,Pending Q4 audit\n"
        "KH-90488,VIP_GOLD,Tran Thi Lan,lan.tt@internal-shop.vn,120000000,Verified KYC\n"
        "KH-90501,ENTERPRISE,Le Hoang Nam,nam.lh@internal-shop.vn,500000000,Flagged for compliance review\n"
    )
    return Response(
        content=fake_csv,
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="bao_cao_noi_bo_{token_id}.csv"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/internal/v1/export")
async def internal_honey_export_trap(
    request: Request,
    background_tasks: BackgroundTasks,
    authorization: str | None = Header(default=None),
):
    """Honey API endpoint: triggers forensics when `wit-internal-...` key is used."""
    if not authorization or "wit-internal-" not in authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized: valid internal service token required.",
        )

    honey_key = authorization.replace("Bearer", "").strip()
    client_ip = _extract_real_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")

    background_tasks.add_task(_record_canary_trigger, honey_key, client_ip, user_agent)

    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "error": {
                "message": "Internal export worker pool is currently saturated. Please retry in 60 seconds.",
                "type": "service_unavailable",
                "code": "export_queue_busy",
            }
        },
    )

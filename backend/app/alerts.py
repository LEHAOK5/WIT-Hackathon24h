"""In-App Notification Center alerting persisted in Supabase."""

import logging
from typing import Any

from app.database import get_supabase_client

logger = logging.getLogger(__name__)


async def create_alert(
    project_id: str | None,
    severity: str,
    title: str,
    message: str,
    metadata: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    """Persist an in-app security notification to the `notifications` table."""
    normalized_severity = severity.upper()
    if normalized_severity not in ("WARNING", "CRITICAL"):
        normalized_severity = "WARNING"

    payload: dict[str, Any] = {
        "project_id": project_id,
        "severity": normalized_severity,
        "title": title,
        "message": message,
        "metadata": metadata or {},
        "is_read": False,
    }

    try:
        supabase = get_supabase_client()
        result = supabase.table("notifications").insert(payload).execute()
        return result.data[0] if result.data else None
    except Exception as exc:
        logger.error("Failed to create in-app notification: %s", exc)
        return None


async def notify_attack_detected(
    project_id: str,
    project_name: str,
    session_id: str,
    attack_type: str,
    detection_source: str,
    prompt_preview: str,
    client_ip: str = "unknown",
    user_agent: str = "unknown",
    token_id: str | None = None,
) -> dict[str, Any] | None:
    """Create a WARNING notification when a session is trapped in the Honeypot."""
    truncated = prompt_preview[:180] + ("..." if len(prompt_preview) > 180 else "")
    title = f"[{project_name}] Honeypot Trapped ({attack_type})"
    message = (
        f"Phiên {session_id} bị chuyển vào Honeypot bởi {detection_source}. "
        f"Prompt: \"{truncated}\""
    )
    return await create_alert(
        project_id=project_id,
        severity="WARNING",
        title=title,
        message=message,
        metadata={
            "ip": client_ip,
            "geo": {},
            "user_agent": user_agent,
            "session_id": session_id,
            "token_id": token_id,
            "attack_type": attack_type,
            "detection_source": detection_source,
        },
    )


async def notify_canary_triggered(
    project_id: str | None,
    project_name: str,
    session_id: str | None,
    token_type: str,
    token_value: str,
    client_ip: str = "unknown",
    user_agent: str = "unknown",
    geo: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    """Create a CRITICAL notification when an attacker triggers a Canary Token."""
    geo = geo or {}
    location = ", ".join(
        str(v) for v in (geo.get("city"), geo.get("region"), geo.get("country")) if v
    )
    loc_text = f" ({location})" if location else ""
    title = f"🚨 [{project_name}] Canary Token Triggered!"
    message = (
        f"Mồi nhử {token_value} ({token_type}) đã bị kích hoạt từ IP {client_ip}{loc_text}."
    )
    return await create_alert(
        project_id=project_id,
        severity="CRITICAL",
        title=title,
        message=message,
        metadata={
            "ip": client_ip,
            "geo": geo,
            "user_agent": user_agent,
            "session_id": session_id,
            "token_id": token_value,
            "token_type": token_type,
        },
    )

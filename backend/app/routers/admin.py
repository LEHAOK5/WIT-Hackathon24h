"""Admin & Dashboard API router."""

import logging
from typing import Any
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.alerts import send_telegram_message
from app.config import get_settings
from app.database import (
    clear_attack_stage,
    clear_device_block,
    clear_sticky_trap,
    get_supabase_client,
    unban_device_and_ip,
)
from app.security import encrypt_secret, generate_wit_api_key

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/admin", tags=["admin"])


class CreateProjectRequest(BaseModel):
    """Payload for creating a new protected project (defaults to built-in Gemini)."""

    name: str = Field(..., min_length=1, max_length=120)
    upstream_base_url: str = Field(
        default="https://generativelanguage.googleapis.com/v1beta/openai"
    )
    upstream_api_key: str | None = Field(default=None)
    upstream_model: str | None = Field(default="gemini-3.5-flash-lite")
    honeypot_persona: str = Field(default="Trợ lý bán hàng & CSKH nội bộ")
    honeypot_enabled: bool = True
    canary_enabled: bool = True
    telegram_chat_id: str | None = None


@router.post("/projects", status_code=status.HTTP_201_CREATED)
async def create_project(payload: CreateProjectRequest) -> dict[str, Any]:
    """Create a new protected project, encrypt upstream key (or default Gemini key), and issue a `wit-live-` key."""
    settings = get_settings()
    effective_upstream_key = (payload.upstream_api_key or "").strip() or settings.gemini_api_key
    if not effective_upstream_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No upstream API key provided and server GEMINI_API_KEY is not configured.",
        )

    raw_key, key_hash, key_prefix = generate_wit_api_key()
    try:
        encrypted_key = encrypt_secret(effective_upstream_key)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to encrypt upstream API key: {exc}",
        ) from exc

    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("projects")
            .insert(
                {
                    "name": payload.name,
                    "wit_api_key_hash": key_hash,
                    "wit_api_key_prefix": key_prefix,
                    "upstream_base_url": payload.upstream_base_url.rstrip("/"),
                    "upstream_api_key_encrypted": encrypted_key,
                    "upstream_model": payload.upstream_model,
                    "honeypot_persona": payload.honeypot_persona,
                    "honeypot_enabled": payload.honeypot_enabled,
                    "canary_enabled": payload.canary_enabled,
                    "telegram_chat_id": payload.telegram_chat_id,
                }
            )
            .execute()
        )
    except Exception as exc:
        logger.error("Failed to create project: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist project in database.",
        ) from exc

    project = result.data[0]
    project.pop("upstream_api_key_encrypted", None)
    project.pop("wit_api_key_hash", None)
    return {
        "project": project,
        "wit_api_key": raw_key,
    }


@router.get("/projects")
async def list_projects() -> dict[str, Any]:
    """List all registered projects without exposing secrets."""
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("projects")
            .select(
                "id, name, wit_api_key_prefix, upstream_base_url, upstream_model, "
                "honeypot_persona, honeypot_enabled, canary_enabled, telegram_chat_id, "
                "is_active, created_at, updated_at"
            )
            .order("created_at", desc=True)
            .execute()
        )
        return {"projects": result.data or []}
    except Exception as exc:
        logger.error("Failed to list projects: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch projects.",
        ) from exc


@router.delete("/projects/{project_id}")
async def delete_project(project_id: str) -> dict[str, Any]:
    """Permanently delete a project and cascade-delete its logs, canaries, and notifications."""
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("projects")
            .delete()
            .eq("id", project_id)
            .execute()
        )
        if not result.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found.",
            )
        return {"status": "deleted", "project_id": project_id}
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Failed to delete project %s: %s", project_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete project.",
        ) from exc


@router.get("/logs/{project_id}")
async def get_project_logs(project_id: str, limit: int = 500) -> dict[str, Any]:
    """Fetch recent attack logs for a given project."""
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("attack_logs")
            .select("*")
            .eq("project_id", project_id)
            .order("created_at", desc=True)
            .limit(max(1, min(limit, 1000)))
            .execute()
        )
        return {"logs": result.data or []}
    except Exception as exc:
        logger.error("Failed to fetch attack logs for %s: %s", project_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch attack logs.",
        ) from exc


@router.get("/canaries/{project_id}")
async def get_project_canaries(project_id: str, limit: int = 500) -> dict[str, Any]:
    """Fetch canary tokens and trigger forensics for a given project."""
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("canary_tokens")
            .select("*")
            .eq("project_id", project_id)
            .order("created_at", desc=True)
            .limit(max(1, min(limit, 1000)))
            .execute()
        )
        return {"canaries": result.data or []}
    except Exception as exc:
        logger.error("Failed to fetch canary tokens for %s: %s", project_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch canary tokens.",
        ) from exc


@router.delete("/sessions/{project_id}/{session_id}")
async def reset_trapped_session(
    project_id: str,
    session_id: str,
    log_id: str | None = None,
) -> dict[str, Any]:
    """Delete the Redis sticky-session trap key and mark ONLY the targeted log/session legitimate."""
    try:
        deleted = clear_sticky_trap(project_id, session_id)
        deleted += clear_attack_stage(project_id, session_id)
        try:
            supabase = get_supabase_client()
            session_logs = (
                supabase.table("attack_logs")
                .select("client_ip, user_agent")
                .eq("project_id", project_id)
                .eq("session_id", session_id)
                .limit(5)
                .execute()
            )
            for slog in (session_logs.data or []):
                try:
                    clear_device_block(
                        project_id,
                        str(slog.get("client_ip") or ""),
                        str(slog.get("user_agent") or ""),
                    )
                except Exception:
                    pass

            query = supabase.table("attack_logs").update(
                {
                    "attack_type": "NONE",
                    "severity": "low",
                    "detection_source": "none",
                    "confidence": 0.05,
                    "honeypot_response": None,
                    "metadata": {"route_branch": "PRODUCTION", "unlocked_by_admin": True},
                }
            ).eq("project_id", project_id)

            if log_id:
                query = query.eq("id", log_id)
            else:
                query = query.eq("session_id", session_id)

            query.execute()
        except Exception as db_exc:
            logger.warning("Failed to update attack_logs on session unlock: %s", db_exc)

        return {
            "status": "reset",
            "project_id": project_id,
            "session_id": session_id,
            "log_id": log_id,
            "deleted_keys": deleted,
        }
    except Exception as exc:
        logger.error("Failed to reset session %s/%s: %s", project_id, session_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to clear session trap in Redis.",
        ) from exc


@router.get("/notifications")
async def list_notifications(limit: int = 30) -> dict[str, Any]:
    """Fetch the latest in-app notifications and total unread count."""
    try:
        supabase = get_supabase_client()
        safe_limit = max(1, min(limit, 100))
        items_res = (
            supabase.table("notifications")
            .select("*")
            .order("created_at", desc=True)
            .limit(safe_limit)
            .execute()
        )
        unread_res = (
            supabase.table("notifications")
            .select("id", count="exact")
            .eq("is_read", False)
            .execute()
        )
        unread_count = (
            unread_res.count
            if unread_res.count is not None
            else len(unread_res.data or [])
        )
        return {
            "notifications": items_res.data or [],
            "unread_count": unread_count,
        }
    except Exception as exc:
        logger.error("Failed to fetch notifications: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch notifications.",
        ) from exc


@router.patch("/notifications/read-all")
async def mark_all_notifications_read() -> dict[str, Any]:
    """Mark all unread notifications as read."""
    try:
        supabase = get_supabase_client()
        supabase.table("notifications").update({"is_read": True}).eq(
            "is_read", False
        ).execute()
        return {"status": "ok"}
    except Exception as exc:
        logger.error("Failed to mark all notifications read: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to mark all notifications read.",
        ) from exc


@router.patch("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str) -> dict[str, Any]:
    """Mark a single notification as read."""
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("notifications")
            .update({"is_read": True})
            .eq("id", notification_id)
            .execute()
        )
        return {"status": "ok", "notification": result.data[0] if result.data else None}
    except Exception as exc:
        logger.error("Failed to mark notification %s read: %s", notification_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to mark notification as read.",
        ) from exc


@router.get("/banned-devices/{project_id}")
async def list_banned_devices(project_id: str, limit: int = 100) -> dict[str, Any]:
    """List permanently banned devices/IPs for a project."""
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("banned_devices")
            .select("*")
            .eq("project_id", project_id)
            .order("banned_at", desc=True)
            .limit(max(1, min(limit, 500)))
            .execute()
        )
        return {"banned_devices": result.data or []}
    except Exception as exc:
        logger.error("Failed to fetch banned_devices for %s: %s", project_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch banned devices.",
        ) from exc


@router.delete("/banned-devices/{project_id}/{device_id}")
async def unban_device(project_id: str, device_id: str) -> dict[str, Any]:
    """Unban a device & its IP from both Redis and Supabase `banned_devices`."""
    try:
        deleted = unban_device_and_ip(project_id=project_id, device_id=device_id)
        return {
            "status": "unbanned",
            "project_id": project_id,
            "device_id": device_id,
            "deleted_keys": deleted,
        }
    except Exception as exc:
        logger.error("Failed to unban device %s/%s: %s", project_id, device_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to unban device.",
        ) from exc


class TestTelegramRequest(BaseModel):
    """Optional payload for testing Telegram alert delivery."""

    chat_id: str | None = Field(default=None)
    project_id: str | None = Field(default=None)


@router.post("/test-telegram")
async def test_telegram_connection(payload: TestTelegramRequest | None = None) -> dict[str, Any]:
    """Send a test confirmation message to Telegram Bot."""
    chat_id = payload.chat_id if payload else None
    project_id = payload.project_id if payload else None
    ok, detail = await send_telegram_message(
        text=(
            "🟢 <b>WIT-Gate: Kết nối Telegram Bot thành công!</b>\n"
            "Hệ thống đã sẵn sàng gửi cảnh báo bảo mật song song cùng Web App theo thời gian thực."
        ),
        chat_id=chat_id,
        project_id=project_id,
    )
    if not ok:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail,
        )
    return {"status": "sent", "message": "Đã gửi tin nhắn kiểm tra tới Telegram thành công!"}

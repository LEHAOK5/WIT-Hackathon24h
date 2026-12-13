"""Admin & Dashboard API router."""

import asyncio
import logging
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.alerts import send_telegram_message
from app.config import get_settings
from app.database import (
    build_ban_device_key,
    build_ban_ip_key,
    build_project_ban_dev_key,
    build_project_ban_ip_key,
    build_project_ban_uid_key,
    build_project_suspect_hw_key,
    clear_attack_stage,
    clear_device_block,
    clear_sticky_trap,
    get_redis_client,
    get_supabase_client,
    unban_device_and_ip,
)
from app.routers.auth import get_optional_platform_user, require_super_admin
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
async def create_project(
    payload: CreateProjectRequest,
    current_user: dict[str, Any] | None = Depends(get_optional_platform_user),
) -> dict[str, Any]:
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
                    "owner_id": current_user.get("id") if current_user else None,
                    "owner_email": current_user.get("email") if current_user else None,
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
async def list_projects(
    current_user: dict[str, Any] | None = Depends(get_optional_platform_user),
) -> dict[str, Any]:
    """List registered projects (scoped to current Google user if authenticated)."""
    try:
        supabase = get_supabase_client()
        q = supabase.table("projects").select(
            "id, name, wit_api_key_prefix, upstream_base_url, upstream_model, "
            "honeypot_persona, honeypot_enabled, canary_enabled, telegram_chat_id, "
            "owner_id, owner_email, is_active, created_at, updated_at"
        )
        if current_user and current_user.get("email"):
            email = current_user["email"]
            q = q.or_(f"owner_email.eq.{email},owner_email.is.null")
        result = q.order("created_at", desc=True).execute()
        return {"projects": result.data or []}
    except Exception as exc:
        logger.error("Failed to list projects: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch projects.",
        ) from exc


@router.delete("/projects/{project_id}")
async def delete_project(project_id: str) -> dict[str, Any]:
    """Permanently delete a project and cascade-delete its logs, canaries, and device bans."""
    try:
        # 1. Clear all banned devices & Redis keys for this project before deleting it
        try:
            await clear_all_banned_devices(project_id)
        except Exception as ban_exc:
            logger.warning("Cleanup banned devices during project delete failed: %s", ban_exc)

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


@router.get("/banned-devices")
async def list_all_banned_devices(
    project_id: str | None = None,
    limit: int = 200,
) -> dict[str, Any]:
    """List banned devices/IPs, optionally filtered by project_id, newest first."""
    try:
        supabase = get_supabase_client()
        q = supabase.table("banned_devices").select("*")
        if project_id:
            q = q.eq("project_id", project_id)
        result = q.order("banned_at", desc=True).limit(max(1, min(limit, 500))).execute()
        return {"banned_devices": result.data or []}
    except Exception as exc:
        logger.error("Failed to fetch banned_devices: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch banned devices.",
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


@router.delete("/banned-devices/clear-all")
async def clear_all_banned_devices(project_id: str | None = None) -> dict[str, Any]:
    """Unban ALL devices & IPs from both Redis and Supabase `banned_devices`."""
    try:
        supabase = get_supabase_client()
        redis = get_redis_client()
        q = supabase.table("banned_devices").select("*")
        if project_id:
            q = q.eq("project_id", project_id)
        rows = q.execute().data or []

        deleted_keys = 0
        for r in rows:
            dev_id = str(r.get("device_id") or "").strip()
            ip_addr = str(r.get("ip_address") or "").strip()
            proj_id = str(r.get("project_id") or "").strip()
            hw_hash = str(r.get("hw_hash") or "").strip()
            user_id = str(r.get("user_id") or "").strip()
            ua = str(r.get("user_agent") or "")
            if dev_id:
                deleted_keys += int(redis.delete(build_ban_device_key(dev_id)) or 0)
                if proj_id:
                    deleted_keys += int(redis.delete(build_project_ban_dev_key(proj_id, dev_id)) or 0)
            if ip_addr and ip_addr not in ("unknown", "127.0.0.1", "::1"):
                deleted_keys += int(redis.delete(build_ban_ip_key(ip_addr)) or 0)
                if proj_id:
                    deleted_keys += int(redis.delete(build_project_ban_ip_key(proj_id, ip_addr)) or 0)
            if proj_id and hw_hash:
                deleted_keys += int(redis.delete(build_project_suspect_hw_key(proj_id, hw_hash)) or 0)
            if proj_id and user_id:
                deleted_keys += int(redis.delete(build_project_ban_uid_key(proj_id, user_id)) or 0)
            if proj_id:
                try:
                    deleted_keys += clear_device_block(proj_id, ip_addr, ua, dev_id or None)
                except Exception:
                    pass

        del_q = supabase.table("banned_devices").delete()
        if project_id:
            del_q = del_q.eq("project_id", project_id)
        else:
            del_q = del_q.neq("id", "00000000-0000-0000-0000-000000000000")
        del_q.execute()

        return {
            "status": "cleared_all",
            "cleared_count": len(rows),
            "deleted_keys": deleted_keys,
        }
    except Exception as exc:
        logger.error("Failed to clear all banned devices: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to clear all banned devices.",
        ) from exc


@router.delete("/banned-devices/{ban_id}")
async def unban_device_by_id(ban_id: str) -> dict[str, Any]:
    """Unban a single device by banned_devices.id, deleting both device & IP Redis keys."""
    try:
        supabase = get_supabase_client()
        redis = get_redis_client()
        res = (
            supabase.table("banned_devices")
            .select("*")
            .eq("id", ban_id)
            .limit(1)
            .execute()
        )
        if not res.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Banned device record not found.",
            )
        row = res.data[0]
        dev_id = str(row.get("device_id") or "").strip()
        ip_addr = str(row.get("ip_address") or "").strip()
        proj_id = str(row.get("project_id") or "").strip()
        hw_hash = str(row.get("hw_hash") or "").strip()
        user_id = str(row.get("user_id") or "").strip()
        ua = str(row.get("user_agent") or "")

        deleted_keys = 0
        if dev_id:
            deleted_keys += int(redis.delete(build_ban_device_key(dev_id)) or 0)
            if proj_id:
                deleted_keys += int(redis.delete(build_project_ban_dev_key(proj_id, dev_id)) or 0)
        if ip_addr and ip_addr not in ("unknown", "127.0.0.1", "::1"):
            deleted_keys += int(redis.delete(build_ban_ip_key(ip_addr)) or 0)
            if proj_id:
                deleted_keys += int(redis.delete(build_project_ban_ip_key(proj_id, ip_addr)) or 0)
        if proj_id and hw_hash:
            deleted_keys += int(redis.delete(build_project_suspect_hw_key(proj_id, hw_hash)) or 0)
        if proj_id and user_id:
            deleted_keys += int(redis.delete(build_project_ban_uid_key(proj_id, user_id)) or 0)
        if proj_id:
            try:
                deleted_keys += clear_device_block(proj_id, ip_addr, ua, dev_id or None)
            except Exception:
                pass

        supabase.table("banned_devices").delete().eq("id", ban_id).execute()
        return {
            "status": "unbanned",
            "id": ban_id,
            "device_id": dev_id,
            "ip_address": ip_addr,
            "deleted_keys": deleted_keys,
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Failed to unban device %s: %s", ban_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to unban device.",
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


@router.get("/sessions/{session_id}/timeline")
async def get_session_attack_timeline(
    session_id: str,
    project_id: str | None = None,
) -> dict[str, Any]:
    """Aggregate attack_logs and triggered canary_tokens into a chronological timeline."""
    try:
        supabase = get_supabase_client()

        def _fetch_logs():
            q = supabase.table("attack_logs").select("*").eq("session_id", session_id)
            if project_id:
                q = q.eq("project_id", project_id)
            return q.order("created_at", desc=False).limit(200).execute().data or []

        def _fetch_canaries():
            q = supabase.table("canary_tokens").select("*").eq("session_id", session_id)
            if project_id:
                q = q.eq("project_id", project_id)
            return q.order("created_at", desc=False).limit(200).execute().data or []

        logs_data, canaries_data = await asyncio.gather(
            asyncio.to_thread(_fetch_logs),
            asyncio.to_thread(_fetch_canaries),
        )

        events: list[dict[str, Any]] = []
        fingerprint: dict[str, Any] = {
            "ip": "—",
            "geo": {},
            "user_agent": "—",
            "client_tool": "—",
            "accept_language": "—",
            "referer": "—",
        }

        for log in logs_data:
            meta = log.get("metadata") if isinstance(log.get("metadata"), dict) else {}
            is_honeypot = bool(log.get("honeypot_response")) or log.get("detection_source") != "none"
            if log.get("client_ip"):
                fingerprint["ip"] = log["client_ip"]
            if isinstance(meta.get("geo"), dict) and meta["geo"]:
                fingerprint["geo"] = meta["geo"]
            if log.get("user_agent"):
                fingerprint["user_agent"] = log["user_agent"]

            events.append(
                {
                    "id": log.get("id"),
                    "kind": "honeypot_reply" if is_honeypot else "user_probe",
                    "timestamp": log.get("created_at"),
                    "title": (
                        f"Dính bẫy Honeypot ({meta.get('deception_stage') or log.get('attack_type')})"
                        if is_honeypot
                        else "Hỏi dò (Người dùng chính đáng)"
                    ),
                    "prompt": log.get("user_prompt"),
                    "response": log.get("honeypot_response"),
                    "risk_score": round(float(log.get("confidence") or 0.05) * 100),
                    "attack_type": log.get("attack_type"),
                    "stage": meta.get("stage"),
                    "ip": log.get("client_ip"),
                    "user_agent": log.get("user_agent"),
                }
            )

        for c in canaries_data:
            if not c.get("is_triggered"):
                continue
            geo = c.get("geo_info") if isinstance(c.get("geo_info"), dict) else {}
            fp = geo.get("fingerprint") if isinstance(geo.get("fingerprint"), dict) else {}
            if c.get("triggered_ip"):
                fingerprint["ip"] = c["triggered_ip"]
            if geo:
                fingerprint["geo"] = geo
            if c.get("triggered_user_agent"):
                fingerprint["user_agent"] = c["triggered_user_agent"]
            if fp.get("client_tool"):
                fingerprint["client_tool"] = fp["client_tool"]
            if fp.get("accept_language"):
                fingerprint["accept_language"] = fp["accept_language"]
            if fp.get("referer"):
                fingerprint["referer"] = fp["referer"]

            events.append(
                {
                    "id": c.get("id"),
                    "kind": "canary_triggered",
                    "timestamp": c.get("last_triggered_at") or c.get("created_at"),
                    "title": f"Kích hoạt mồi nhử {c.get('token_type')}: {c.get('token_value')}",
                    "token_value": c.get("token_value"),
                    "token_type": c.get("token_type"),
                    "triggered_count": c.get("triggered_count"),
                    "ip": c.get("triggered_ip"),
                    "user_agent": c.get("triggered_user_agent"),
                    "fingerprint": fp,
                }
            )

        events.sort(key=lambda e: str(e.get("timestamp") or ""))
        return {
            "session_id": session_id,
            "fingerprint": fingerprint,
            "timeline": events,
        }
    except Exception as exc:
        logger.error("Failed to build timeline for %s: %s", session_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to build session attack timeline.",
        ) from exc


class SuperUpdateProjectRequest(BaseModel):
    """Super Admin payload to modify any user's project features/settings."""

    name: str | None = None
    is_active: bool | None = None
    honeypot_enabled: bool | None = None
    canary_enabled: bool | None = None
    honeypot_persona: str | None = None
    upstream_model: str | None = None
    telegram_chat_id: str | None = None


class SuperUpdateUserRequest(BaseModel):
    """Super Admin payload to suspend/unsuspend or update a platform user."""

    is_suspended: bool | None = None
    role: str | None = None


@router.get("/super/overview")
async def super_admin_overview(
    _: dict[str, Any] = Depends(require_super_admin),
) -> dict[str, Any]:
    """Platform Developer Super Admin overview: all users, all projects, and global stats."""
    try:
        supabase = get_supabase_client()
        users_res, projects_res, logs_res, banned_res = await asyncio.gather(
            asyncio.to_thread(
                lambda: supabase.table("platform_users")
                .select("*")
                .order("created_at", desc=True)
                .execute()
                .data
                or []
            ),
            asyncio.to_thread(
                lambda: supabase.table("projects")
                .select(
                    "id, name, wit_api_key_prefix, upstream_base_url, upstream_model, "
                    "honeypot_persona, honeypot_enabled, canary_enabled, telegram_chat_id, "
                    "owner_id, owner_email, is_active, created_at, updated_at"
                )
                .order("created_at", desc=True)
                .execute()
                .data
                or []
            ),
            asyncio.to_thread(
                lambda: supabase.table("attack_logs")
                .select("id, project_id, detection_source, honeypot_response")
                .limit(2000)
                .execute()
                .data
                or []
            ),
            asyncio.to_thread(
                lambda: supabase.table("banned_devices")
                .select("id, project_id")
                .limit(1000)
                .execute()
                .data
                or []
            ),
        )

        proj_count_by_email: dict[str, int] = {}
        for p in projects_res:
            em = str(p.get("owner_email") or "").lower()
            if em:
                proj_count_by_email[em] = proj_count_by_email.get(em, 0) + 1

        enriched_users = [
            {
                **u,
                "project_count": proj_count_by_email.get(str(u.get("email") or "").lower(), 0),
            }
            for u in users_res
        ]

        total_attacks = sum(
            1
            for l in logs_res
            if l.get("honeypot_response") or l.get("detection_source") != "none"
        )

        return {
            "stats": {
                "total_users": len(users_res),
                "total_projects": len(projects_res),
                "total_requests": len(logs_res),
                "total_attacks": total_attacks,
                "total_banned_devices": len(banned_res),
            },
            "users": enriched_users,
            "projects": projects_res,
        }
    except Exception as exc:
        logger.error("Super admin overview failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Không thể tải dữ liệu quản trị toàn nền tảng.",
        ) from exc


@router.patch("/super/projects/{project_id}")
async def super_admin_update_project(
    project_id: str,
    payload: SuperUpdateProjectRequest,
    _: dict[str, Any] = Depends(require_super_admin),
) -> dict[str, Any]:
    """Allow Super Admin to modify any user's project settings."""
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Không có trường nào cần cập nhật.",
        )
    try:
        supabase = get_supabase_client()
        res = (
            supabase.table("projects")
            .update(updates)
            .eq("id", project_id)
            .execute()
        )
        if not res.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không tìm thấy dự án.",
            )
        proj = res.data[0]
        proj.pop("upstream_api_key_encrypted", None)
        proj.pop("wit_api_key_hash", None)
        return {"project": proj}
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Super admin update project failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Cập nhật dự án thất bại.",
        ) from exc


@router.patch("/super/users/{user_id}")
async def super_admin_update_user(
    user_id: str,
    payload: SuperUpdateUserRequest,
    _: dict[str, Any] = Depends(require_super_admin),
) -> dict[str, Any]:
    """Allow Super Admin to suspend/unsuspend or change role of a platform user."""
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Không có trường nào cần cập nhật.",
        )
    try:
        supabase = get_supabase_client()
        res = (
            supabase.table("platform_users")
            .update(updates)
            .eq("id", user_id)
            .execute()
        )
        if not res.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không tìm thấy user.",
            )
        return {"user": res.data[0]}
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Super admin update user failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Cập nhật user thất bại.",
        ) from exc

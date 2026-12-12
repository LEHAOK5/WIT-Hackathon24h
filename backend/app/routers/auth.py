"""Authentication router: Google OAuth user sync & Super Admin password login with 5-attempt lockout."""

import hashlib
import hmac
import logging
import time
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Header, HTTPException, Request, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.config import get_settings
from app.database import (
    clear_admin_failed_attempts,
    get_admin_lock_remaining,
    get_supabase_client,
    record_admin_failed_attempt,
)
from app.routers.proxy import _extract_client_ip

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["auth"])


def _get_signing_secret() -> bytes:
    """Return HMAC signing secret for Super Admin session tokens."""
    settings = get_settings()
    secret = (settings.admin_jwt_secret or settings.fernet_key or "wit-gate-admin-secret").strip()
    return secret.encode("utf-8")


def create_admin_token(ttl_seconds: int = 43200) -> str:
    """Create a signed HMAC-SHA256 Super Admin token valid for 12 hours."""
    exp = int(time.time()) + ttl_seconds
    payload = f"wit-admin.{exp}"
    sig = hmac.new(_get_signing_secret(), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def verify_admin_token(token: str | None) -> bool:
    """Verify Super Admin token signature and expiration."""
    if not token or not token.startswith("wit-admin."):
        return False
    parts = token.strip().split(".")
    if len(parts) != 3:
        return False
    _, exp_str, sig = parts
    try:
        exp = int(exp_str)
    except ValueError:
        return False
    if exp < int(time.time()):
        return False
    payload = f"wit-admin.{exp}"
    expected = hmac.new(_get_signing_secret(), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(sig, expected)


async def require_super_admin(
    x_admin_token: str | None = Header(default=None),
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    """FastAPI dependency enforcing valid Platform Developer Super Admin session."""
    candidate = (x_admin_token or "").strip()
    if not candidate and authorization and authorization.startswith("Bearer "):
        candidate = authorization.removeprefix("Bearer ").strip()
    if not verify_admin_token(candidate):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Yêu cầu đăng nhập Super Admin hợp lệ.",
        )
    return {"role": "super_admin"}


def _sync_supabase_user_record(auth_user: Any) -> dict[str, Any]:
    """Upsert verified Supabase Auth Google user into `platform_users`."""
    uid = str(getattr(auth_user, "id", "") or "")
    email = str(getattr(auth_user, "email", "") or "").strip().lower()
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tài khoản Google không có email hợp lệ.",
        )

    meta = getattr(auth_user, "user_metadata", None) or {}
    if not isinstance(meta, dict):
        meta = {}
    full_name = str(meta.get("full_name") or meta.get("name") or email.split("@")[0])
    avatar_url = str(meta.get("avatar_url") or meta.get("picture") or "")
    now_iso = datetime.now(timezone.utc).isoformat()

    supabase = get_supabase_client()
    existing = (
        supabase.table("platform_users")
        .select("*")
        .eq("email", email)
        .limit(1)
        .execute()
    )
    if existing.data:
        row = existing.data[0]
        if row.get("is_suspended"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Tài khoản của bạn đã bị quản trị viên nền tảng tạm khóa.",
            )
        updated = (
            supabase.table("platform_users")
            .update(
                {
                    "auth_user_id": uid or row.get("auth_user_id"),
                    "full_name": full_name,
                    "avatar_url": avatar_url,
                    "last_login_at": now_iso,
                }
            )
            .eq("id", row["id"])
            .execute()
        )
        return updated.data[0] if updated.data else row

    inserted = (
        supabase.table("platform_users")
        .insert(
            {
                "auth_user_id": uid or None,
                "email": email,
                "full_name": full_name,
                "avatar_url": avatar_url,
                "role": "user",
                "is_suspended": False,
                "last_login_at": now_iso,
            }
        )
        .execute()
    )
    return inserted.data[0] if inserted.data else {"email": email, "full_name": full_name, "role": "user"}


async def get_optional_platform_user(
    authorization: str | None = Header(default=None),
) -> dict[str, Any] | None:
    """Verify optional Supabase Auth Bearer JWT and return `platform_users` record."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.removeprefix("Bearer ").strip()
    if not token or token.startswith("wit-admin.") or token.startswith("wit-live-"):
        return None
    try:
        supabase = get_supabase_client()
        user_res = supabase.auth.get_user(token)
        auth_user = getattr(user_res, "user", None)
        if not auth_user:
            return None
        return _sync_supabase_user_record(auth_user)
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("Optional Supabase JWT verification failed: %s", exc)
        return None


class GoogleSyncRequest(BaseModel):
    """Payload containing Supabase Auth access_token after Google OAuth sign-in."""

    access_token: str | None = Field(default=None)


@router.post("/google-sync")
async def sync_google_user(
    payload: GoogleSyncRequest | None = None,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    """Verify Google OAuth Supabase JWT and sync user into `platform_users`."""
    token = (payload.access_token if payload else None) or ""
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Thiếu access_token xác thực Google.",
        )

    try:
        supabase = get_supabase_client()
        user_res = supabase.auth.get_user(token)
        auth_user = getattr(user_res, "user", None)
    except Exception as exc:
        logger.warning("Supabase get_user failed: %s", exc)
        auth_user = None

    if not auth_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn.",
        )

    user_row = _sync_supabase_user_record(auth_user)
    return {"user": user_row}


@router.get("/me")
async def get_current_platform_user(
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    """Return the currently authenticated Google user profile."""
    user = await get_optional_platform_user(authorization)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Chưa đăng nhập tài khoản Google.",
        )
    return {"user": user}


class AdminLoginRequest(BaseModel):
    """Super Admin password login payload."""

    password: str = Field(..., min_length=1, max_length=200)


@router.get("/admin/lock-status")
async def get_admin_login_lock_status(
    request: Request,
    x_device_id: str | None = Header(default=None),
) -> dict[str, Any]:
    """Check if this device/IP is currently locked out from Super Admin login."""
    client_ip = _extract_client_ip(request)
    try:
        remaining = get_admin_lock_remaining(x_device_id, client_ip)
    except Exception:
        remaining = 0
    return {
        "locked": remaining > 0,
        "retry_after_seconds": remaining,
    }


@router.post("/admin/login")
async def super_admin_login(
    payload: AdminLoginRequest,
    request: Request,
    x_device_id: str | None = Header(default=None),
):
    """Authenticate Platform Developer Super Admin with 5-attempt / 5-minute device lockout."""
    client_ip = _extract_client_ip(request)
    try:
        remaining = get_admin_lock_remaining(x_device_id, client_ip)
    except Exception:
        remaining = 0

    if remaining > 0:
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={
                "error": "ADMIN_LOCKED",
                "retry_after_seconds": remaining,
                "message": f"Thiết bị đã bị khóa đăng nhập Admin do sai mật khẩu 5 lần. Vui lòng thử lại sau {remaining} giây.",
            },
        )

    settings = get_settings()
    expected_pw = (settings.platform_admin_password or "WITGateAdmin@2026").strip()
    if not hmac.compare_digest(payload.password.strip(), expected_pw):
        try:
            attempts, lock_secs = record_admin_failed_attempt(
                x_device_id, client_ip, max_attempts=5, lock_seconds=300
            )
        except Exception:
            attempts, lock_secs = 1, 0

        if lock_secs > 0:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "error": "ADMIN_LOCKED",
                    "retry_after_seconds": lock_secs,
                    "message": "Bạn đã nhập sai mật khẩu 5 lần! Thiết bị bị khóa trong 5 phút (300 giây).",
                },
            )

        left = max(0, 5 - attempts)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Mật khẩu Admin không đúng! Còn {left} lần thử trước khi thiết bị bị khóa 5 phút.",
        )

    try:
        clear_admin_failed_attempts(x_device_id, client_ip)
    except Exception:
        pass

    return {
        "token": create_admin_token(),
        "expires_in": 43200,
        "role": "super_admin",
    }

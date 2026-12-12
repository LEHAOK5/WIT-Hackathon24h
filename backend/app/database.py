"""Database (Supabase) and Sticky-Session Cache (Upstash Redis) clients."""

import hashlib
from functools import lru_cache
from supabase import Client, create_client
from upstash_redis import Redis

from app.config import get_settings


@lru_cache
def get_supabase_client() -> Client:
    """Return a cached Supabase client using the service role key."""
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured."
        )
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


@lru_cache
def get_redis_client() -> Redis:
    """Return a cached Upstash Redis REST client."""
    settings = get_settings()
    if not settings.upstash_redis_rest_url or not settings.upstash_redis_rest_token:
        raise RuntimeError(
            "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be configured."
        )
    return Redis(
        url=settings.upstash_redis_rest_url,
        token=settings.upstash_redis_rest_token,
    )


def build_trap_key(project_id: str, session_id: str) -> str:
    """Build the Redis sticky-session trap key."""
    return f"witgate:trap:{project_id}:{session_id}"


def set_sticky_trap(
    project_id: str,
    session_id: str,
    reason: str = "detected",
    ttl_seconds: int | None = None,
) -> None:
    """Mark a session as trapped in Upstash Redis with a 24h default TTL."""
    settings = get_settings()
    redis = get_redis_client()
    key = build_trap_key(project_id, session_id)
    ttl = ttl_seconds if ttl_seconds is not None else settings.trap_session_ttl_seconds
    redis.set(key, reason, ex=ttl)


def is_session_trapped(project_id: str, session_id: str) -> bool:
    """Check whether a session is currently trapped in Upstash Redis."""
    redis = get_redis_client()
    key = build_trap_key(project_id, session_id)
    return redis.get(key) is not None


def clear_sticky_trap(project_id: str, session_id: str) -> int:
    """Delete the sticky-session trap key in Upstash Redis to reset a session."""
    redis = get_redis_client()
    key = build_trap_key(project_id, session_id)
    return int(redis.delete(key) or 0)


def check_rate_limit(client_ip: str, limit: int = 60, window_seconds: int = 60) -> bool:
    """Increment per-IP request counter in Redis; return True if within limit."""
    redis = get_redis_client()
    key = f"witgate:rl:{client_ip}"
    count = int(redis.incr(key))
    if count == 1:
        redis.expire(key, window_seconds)
    return count <= limit


def is_end_user_device(client_ip: str, user_agent: str, device_id: str | None = None) -> bool:
    """Return True if the request identifies an actual end-user device rather than a shared backend."""
    if device_id and device_id.strip():
        return True
    if not client_ip or client_ip in ("unknown", "127.0.0.1", "::1"):
        return False
    ua = (user_agent or "").strip().lower()
    if not ua or ua in ("unknown", "node", "undici", "python-httpx", "python-requests"):
        return False
    return True


def build_device_block_key(
    project_id: str,
    client_ip: str,
    user_agent: str,
    device_id: str | None = None,
) -> str:
    """Build a deterministic Redis key for blocking an attacker's device."""
    raw = (
        f"dev:{device_id.strip()}"
        if device_id and device_id.strip()
        else f"ip_ua:{client_ip.strip()}|{(user_agent or '').strip()[:160]}"
    )
    digest = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]
    return f"witgate:device_block:{project_id}:{digest}"


def set_device_block(
    project_id: str,
    client_ip: str,
    user_agent: str,
    device_id: str | None = None,
    reason: str = "attacker_device",
    ttl_seconds: int | None = None,
) -> bool:
    """Block an attacker's device in Redis for 24h (when end-user device info is present)."""
    if not is_end_user_device(client_ip, user_agent, device_id):
        return False
    settings = get_settings()
    redis = get_redis_client()
    key = build_device_block_key(project_id, client_ip, user_agent, device_id)
    ttl = ttl_seconds if ttl_seconds is not None else settings.trap_session_ttl_seconds
    redis.set(key, reason, ex=ttl)
    return True


def is_device_blocked(
    project_id: str,
    client_ip: str,
    user_agent: str,
    device_id: str | None = None,
) -> bool:
    """Check whether this device is currently blocked in Upstash Redis."""
    if not is_end_user_device(client_ip, user_agent, device_id):
        return False
    redis = get_redis_client()
    key = build_device_block_key(project_id, client_ip, user_agent, device_id)
    return redis.get(key) is not None


def clear_device_block(
    project_id: str,
    client_ip: str,
    user_agent: str,
    device_id: str | None = None,
) -> int:
    """Remove device block in Upstash Redis when an admin unlocks a false-positive session."""
    if not is_end_user_device(client_ip, user_agent, device_id):
        return 0
    redis = get_redis_client()
    key = build_device_block_key(project_id, client_ip, user_agent, device_id)
    return int(redis.delete(key) or 0)


def build_stage_key(project_id: str, session_id: str) -> str:
    """Build Redis key tracking the 3-stage deception counter for a session."""
    return f"witgate:stage:{project_id}:{session_id}"


def increment_attack_stage(
    project_id: str,
    session_id: str,
    ttl_seconds: int | None = None,
) -> int:
    """Increment and return the session's attack stage counter (1, 2, 3...) with 24h TTL."""
    settings = get_settings()
    redis = get_redis_client()
    key = build_stage_key(project_id, session_id)
    stage = int(redis.incr(key))
    if stage == 1:
        ttl = ttl_seconds if ttl_seconds is not None else settings.trap_session_ttl_seconds
        redis.expire(key, ttl)
    return stage


def clear_attack_stage(project_id: str, session_id: str) -> int:
    """Reset the 3-stage deception counter in Redis for a session."""
    redis = get_redis_client()
    return int(redis.delete(build_stage_key(project_id, session_id)) or 0)


def build_ban_device_key(device_id: str) -> str:
    """Build Redis key for a banned device_id."""
    return f"witgate:ban:device:{device_id.strip()}"


def build_ban_ip_key(ip_address: str) -> str:
    """Build Redis key for a banned IP address."""
    return f"witgate:ban:ip:{ip_address.strip()}"


def ban_device_and_ip(
    project_id: str,
    device_id: str | None,
    ip_address: str,
    user_agent: str = "unknown",
    reason: str = "AUTO_BAN",
    force_ip_ban: bool = False,
) -> dict[str, str]:
    """Persist permanent device/IP ban in Redis and Supabase `banned_devices`."""
    redis = get_redis_client()
    clean_dev = (device_id or "").strip()
    clean_ip = (ip_address or "unknown").strip()
    resolved_dev = clean_dev or f"ip-{clean_ip}"

    if clean_dev:
        redis.set(build_ban_device_key(clean_dev), reason)
    if clean_ip and clean_ip not in ("unknown", "127.0.0.1", "::1"):
        if force_ip_ban or is_end_user_device(clean_ip, user_agent, clean_dev or None):
            redis.set(build_ban_ip_key(clean_ip), reason)

    try:
        supabase = get_supabase_client()
        existing = (
            supabase.table("banned_devices")
            .select("id")
            .eq("project_id", project_id)
            .eq("device_id", resolved_dev)
            .limit(1)
            .execute()
        )
        if not existing.data:
            supabase.table("banned_devices").insert(
                {
                    "project_id": project_id,
                    "device_id": resolved_dev,
                    "ip_address": clean_ip,
                    "user_agent": user_agent,
                    "reason": reason,
                }
            ).execute()
    except Exception:
        pass

    return {"device_id": resolved_dev, "ip_address": clean_ip}


def is_device_or_ip_banned(
    device_id: str | None,
    ip_address: str,
    user_agent: str = "unknown",
) -> bool:
    """Check if X-Device-Id or real end-user IP is banned in Redis."""
    redis = get_redis_client()
    clean_dev = (device_id or "").strip()
    if clean_dev and redis.get(build_ban_device_key(clean_dev)) is not None:
        return True
    clean_ip = (ip_address or "").strip()
    if (
        clean_ip
        and clean_ip not in ("unknown", "127.0.0.1", "::1")
        and is_end_user_device(clean_ip, user_agent, clean_dev or None)
        and redis.get(build_ban_ip_key(clean_ip)) is not None
    ):
        return True
    return False


def unban_device_and_ip(
    project_id: str,
    device_id: str,
    ip_address: str | None = None,
) -> int:
    """Remove device & IP ban from Redis and Supabase `banned_devices`."""
    redis = get_redis_client()
    deleted = 0
    clean_dev = device_id.strip()
    if clean_dev:
        deleted += int(redis.delete(build_ban_device_key(clean_dev)) or 0)
    if ip_address and ip_address.strip():
        deleted += int(redis.delete(build_ban_ip_key(ip_address.strip())) or 0)
    try:
        supabase = get_supabase_client()
        rows = (
            supabase.table("banned_devices")
            .select("id, ip_address")
            .eq("project_id", project_id)
            .eq("device_id", clean_dev)
            .execute()
        )
        for r in (rows.data or []):
            r_ip = str(r.get("ip_address") or "").strip()
            if r_ip:
                deleted += int(redis.delete(build_ban_ip_key(r_ip)) or 0)
        supabase.table("banned_devices").delete().eq("project_id", project_id).eq(
            "device_id", clean_dev
        ).execute()
    except Exception:
        pass
    return deleted


def _admin_scope(device_id: str | None, client_ip: str) -> str:
    """Build deterministic scope identifier for Admin brute-force protection."""
    dev = (device_id or "").strip() or "no-dev"
    ip = (client_ip or "unknown").strip()
    return hashlib.sha256(f"{dev}|{ip}".encode("utf-8")).hexdigest()[:24]


def get_admin_lock_remaining(device_id: str | None, client_ip: str) -> int:
    """Return remaining lockout seconds (>0) if device/IP failed Admin login 5 times."""
    redis = get_redis_client()
    scope = _admin_scope(device_id, client_ip)
    lock_key = f"witgate:admin_lock:{scope}"
    if redis.get(lock_key) is None:
        return 0
    ttl = int(redis.ttl(lock_key) or 0)
    return max(0, ttl)


def record_admin_failed_attempt(
    device_id: str | None,
    client_ip: str,
    max_attempts: int = 5,
    lock_seconds: int = 300,
) -> tuple[int, int]:
    """Increment Admin failed password counter; lock device for 5 minutes after 5 failures."""
    redis = get_redis_client()
    scope = _admin_scope(device_id, client_ip)
    fail_key = f"witgate:admin_fail:{scope}"
    lock_key = f"witgate:admin_lock:{scope}"

    attempts = int(redis.incr(fail_key))
    if attempts == 1:
        redis.expire(fail_key, lock_seconds)

    if attempts >= max_attempts:
        redis.set(lock_key, "locked", ex=lock_seconds)
        redis.delete(fail_key)
        return attempts, lock_seconds

    return attempts, 0


def clear_admin_failed_attempts(device_id: str | None, client_ip: str) -> None:
    """Reset Admin failed attempt counter after a successful login."""
    redis = get_redis_client()
    scope = _admin_scope(device_id, client_ip)
    redis.delete(f"witgate:admin_fail:{scope}")
    redis.delete(f"witgate:admin_lock:{scope}")

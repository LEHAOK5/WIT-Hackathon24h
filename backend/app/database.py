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

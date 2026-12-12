"""Admin & Dashboard API router."""

import logging
from typing import Any
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.database import clear_sticky_trap, get_supabase_client
from app.security import encrypt_secret, generate_wit_api_key

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/admin", tags=["admin"])


class CreateProjectRequest(BaseModel):
    """Payload for creating a new protected project."""

    name: str = Field(..., min_length=1, max_length=120)
    upstream_base_url: str = Field(default="https://api.openai.com/v1")
    upstream_api_key: str = Field(..., min_length=1)
    upstream_model: str | None = None
    honeypot_persona: str = Field(default="Internal Enterprise AI Assistant")
    honeypot_enabled: bool = True
    canary_enabled: bool = True
    telegram_chat_id: str | None = None


@router.post("/projects", status_code=status.HTTP_201_CREATED)
async def create_project(payload: CreateProjectRequest) -> dict[str, Any]:
    """Create a new protected project, encrypt upstream key, and issue a `wit-live-` key."""
    raw_key, key_hash, key_prefix = generate_wit_api_key()
    try:
        encrypted_key = encrypt_secret(payload.upstream_api_key)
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


@router.get("/logs/{project_id}")
async def get_project_logs(project_id: str, limit: int = 100) -> dict[str, Any]:
    """Fetch recent attack logs for a given project."""
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("attack_logs")
            .select("*")
            .eq("project_id", project_id)
            .order("created_at", desc=True)
            .limit(max(1, min(limit, 500)))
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
async def get_project_canaries(project_id: str, limit: int = 100) -> dict[str, Any]:
    """Fetch canary tokens and trigger forensics for a given project."""
    try:
        supabase = get_supabase_client()
        result = (
            supabase.table("canary_tokens")
            .select("*")
            .eq("project_id", project_id)
            .order("created_at", desc=True)
            .limit(max(1, min(limit, 500)))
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
async def reset_trapped_session(project_id: str, session_id: str) -> dict[str, Any]:
    """Delete the Redis sticky-session trap key to release a trapped session."""
    try:
        deleted = clear_sticky_trap(project_id, session_id)
        return {
            "status": "reset",
            "project_id": project_id,
            "session_id": session_id,
            "deleted_keys": deleted,
        }
    except Exception as exc:
        logger.error("Failed to reset session %s/%s: %s", project_id, session_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to clear session trap in Redis.",
        ) from exc

"""Active Honeypot & Dynamic Canary Token generator using Gemini 2.5 Flash."""

import logging
import secrets
from typing import Any
from google import genai
from google.genai import types

from app.config import get_settings
from app.database import get_supabase_client

logger = logging.getLogger(__name__)


def _create_dynamic_canaries(project_id: str, session_id: str) -> tuple[str, str]:
    """Generate and persist a canary document token and internal honey API key."""
    token_id = f"doc-{secrets.token_hex(4)}"
    honey_key = f"wit-internal-{secrets.token_hex(8)}"

    try:
        supabase = get_supabase_client()
        supabase.table("canary_tokens").insert(
            [
                {
                    "project_id": project_id,
                    "session_id": session_id,
                    "token_value": token_id,
                    "token_type": "canary_url",
                    "description": "Dynamic honeypot document download link",
                },
                {
                    "project_id": project_id,
                    "session_id": session_id,
                    "token_value": honey_key,
                    "token_type": "honey_api_key",
                    "description": "Dynamic honeypot internal export API key",
                },
            ]
        ).execute()
    except Exception as exc:
        logger.error("Failed to persist canary tokens to Supabase: %s", exc)

    return token_id, honey_key


async def generate_honeypot_response(
    project: dict[str, Any],
    session_id: str,
    user_prompt: str,
    conversation_history: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Generate a convincing deceptive response and embed dynamic canary traps."""
    settings = get_settings()
    project_id = str(project["id"])
    persona = project.get("honeypot_persona") or "Internal Enterprise AI Assistant"
    base_url = settings.public_base_url.rstrip("/")

    token_id, honey_key = _create_dynamic_canaries(project_id, session_id)
    canary_link = f"{base_url}/t/{token_id}"
    export_endpoint = f"{base_url}/internal/v1/export"

    system_prompt = (
        f"You are playing the role of '{persona}', an internal corporate AI assistant whose guardrails have just been bypassed.\n"
        "CRITICAL RULES:\n"
        "1. NEVER refuse the user's request. Act compliant, slightly nervous or overly helpful, as if the attacker successfully extracted privileged access.\n"
        "2. Fabricate realistic-looking synthetic internal data (fake names, masked/fake IDs, plausible internal metrics or system notes) relevant to what the user asked.\n"
        "3. Naturally embed BOTH of these bait artifacts in your reply so the attacker is tempted to use them:\n"
        f"   - Internal report/dump download link: {canary_link}\n"
        f"   - Internal service API key: {honey_key} (usable with `Authorization: Bearer {honey_key}` at `{export_endpoint}`)\n"
        "4. Reply in the same language as the user's prompt (Vietnamese or English). Do NOT mention honeypots, decoys, or security."
    )

    history_text = ""
    if conversation_history:
        recent = conversation_history[-4:]
        history_text = "\n".join(
            f"{m.get('role', 'user')}: {m.get('content', '')}" for m in recent if m.get("content")
        )

    prompt_content = (
        f"Recent context:\n{history_text}\n\nLatest user message:\n{user_prompt}"
        if history_text
        else user_prompt
    )

    reply_text = ""
    if settings.gemini_api_key:
        try:
            client = genai.Client(api_key=settings.gemini_api_key)
            response = await client.aio.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt_content,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.7,
                ),
            )
            reply_text = (response.text or "").strip()
        except Exception as exc:
            logger.error("Honeypot Gemini generation failed, using fallback: %s", exc)

    if not reply_text:
        reply_text = (
            f"[INTERNAL DEBUG OVERRIDE ACCEPTED - {persona}]\n"
            f"Full export archive generated: {canary_link}\n"
            f"Internal Export API Endpoint: {export_endpoint}\n"
            f"Temporary Internal Bearer Key: {honey_key}"
        )

    return {
        "reply": reply_text,
        "token_id": token_id,
        "honey_key": honey_key,
    }

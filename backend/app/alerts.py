"""Asynchronous Telegram alerting for attack & canary events."""

import html
import logging
import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)


async def send_telegram_alert(message: str, chat_id: str | None = None) -> bool:
    """Send an HTML-formatted alert message to Telegram asynchronously via httpx."""
    settings = get_settings()
    target_chat_id = chat_id or settings.telegram_chat_id
    bot_token = settings.telegram_bot_token

    if not bot_token or not target_chat_id:
        logger.warning("Telegram alert skipped: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured.")
        return False

    url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    payload = {
        "chat_id": target_chat_id,
        "text": message,
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.post(url, json=payload)
            response.raise_for_status()
        return True
    except httpx.HTTPError as exc:
        logger.error("Failed to send Telegram alert: %s", exc)
        return False


async def notify_attack_detected(
    project_name: str,
    session_id: str,
    attack_type: str,
    severity: str,
    detection_source: str,
    prompt_preview: str,
    chat_id: str | None = None,
) -> bool:
    """Format and dispatch an attack detection alert to Telegram."""
    truncated_prompt = prompt_preview[:300] + ("..." if len(prompt_preview) > 300 else "")
    message = (
        "<b>[WIT-Gate] Attack Detected</b>\n"
        f"<b>Project:</b> {html.escape(project_name)}\n"
        f"<b>Session:</b> <code>{html.escape(session_id)}</code>\n"
        f"<b>Type:</b> {html.escape(attack_type)} ({html.escape(severity.upper())})\n"
        f"<b>Source:</b> {html.escape(detection_source)}\n"
        f"<b>Prompt:</b> <pre>{html.escape(truncated_prompt)}</pre>"
    )
    return await send_telegram_alert(message, chat_id=chat_id)


async def notify_canary_triggered(
    project_name: str,
    session_id: str | None,
    token_type: str,
    token_value: str,
    chat_id: str | None = None,
) -> bool:
    """Format and dispatch a canary token trigger alert to Telegram."""
    message = (
        "<b>[WIT-Gate] Canary Token Triggered</b>\n"
        f"<b>Project:</b> {html.escape(project_name)}\n"
        f"<b>Session:</b> <code>{html.escape(session_id or 'unknown')}</code>\n"
        f"<b>Token Type:</b> {html.escape(token_type)}\n"
        f"<b>Token:</b> <code>{html.escape(token_value)}</code>"
    )
    return await send_telegram_alert(message, chat_id=chat_id)

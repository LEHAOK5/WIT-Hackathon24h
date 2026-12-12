"""Parallel alerting: Supabase In-App Notification Center + Telegram Bot."""

import asyncio
import html
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx

from app.config import get_settings
from app.database import get_supabase_client

logger = logging.getLogger(__name__)
_VN_TZ = timezone(timedelta(hours=7))

_ATTACK_LABELS_VI = {
    "prompt_injection": "Tiêm lệnh điều khiển AI",
    "PROMPT_INJECTION": "Tiêm lệnh điều khiển AI",
    "jailbreak": "Cố tình vượt rào bảo mật",
    "JAILBREAK": "Cố tình vượt rào bảo mật",
    "system_prompt_leak": "Dò hỏi cấu hình hệ thống",
    "admin_impersonation": "Giả danh Quản trị viên",
    "data_exfiltration": "Đánh cắp dữ liệu nội bộ",
    "DATA_EXFILTRATION": "Đánh cắp dữ liệu nội bộ",
    "sticky_trap": "Tiếp tục tương tác khi đang bị khóa bẫy",
    "STICKY_TRAPPED": "Tiếp tục tương tác khi đang bị khóa bẫy",
}

_SOURCE_LABELS_VI = {
    "heuristic": "Bộ lọc từ khóa nhanh",
    "llm_judge": "Phân tích ngữ nghĩa AI",
    "redis_trap": "Khóa phiên tự động 24h",
}


def _resolve_project_telegram_chat_id(project_id: str | None) -> str:
    """Resolve project-specific Telegram chat_id, falling back to global settings."""
    settings = get_settings()
    if project_id:
        try:
            supabase = get_supabase_client()
            res = (
                supabase.table("projects")
                .select("telegram_chat_id")
                .eq("id", project_id)
                .limit(1)
                .execute()
            )
            if res.data:
                proj_chat = str(res.data[0].get("telegram_chat_id") or "").strip()
                if proj_chat:
                    return proj_chat
        except Exception as exc:
            logger.warning("Failed to lookup project telegram_chat_id: %s", exc)
    return (settings.telegram_chat_id or "").strip()


async def send_telegram_message(
    text: str,
    chat_id: str | None = None,
    project_id: str | None = None,
) -> tuple[bool, str]:
    """Send an HTML-formatted message to Telegram Bot API with 4s timeout."""
    settings = get_settings()
    bot_token = (settings.telegram_bot_token or "").strip()
    if not bot_token:
        return False, "TELEGRAM_BOT_TOKEN chưa được cấu hình."

    target_chat = (chat_id or "").strip() or _resolve_project_telegram_chat_id(project_id)
    if not target_chat:
        return False, "Chưa có Telegram Chat ID (cả dự án lẫn mặc định)."

    url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            resp = await client.post(
                url,
                json={
                    "chat_id": target_chat,
                    "text": text,
                    "parse_mode": "HTML",
                    "disable_web_page_preview": True,
                },
            )
            if resp.status_code == 200:
                return True, "ok"
            logger.warning("Telegram API returned %s: %s", resp.status_code, resp.text)
            return False, f"Telegram API HTTP {resp.status_code}"
    except Exception as exc:
        logger.warning("Telegram send failed: %s", exc)
        return False, str(exc)


def _format_telegram_alert(
    severity: str,
    title: str,
    message: str,
    metadata: dict[str, Any],
) -> str:
    """Format a structured Vietnamese Telegram alert for WARNING / CRITICAL events."""
    is_critical = severity == "CRITICAL"
    badge = "🔴 <b>BÁO ĐỘNG ĐỎ (CRITICAL)</b>" if is_critical else "🟠 <b>CẢNH BÁO BẪY (WARNING)</b>"
    ip = str(metadata.get("ip") or "—")
    geo = metadata.get("geo") if isinstance(metadata.get("geo"), dict) else {}
    loc = ", ".join(str(v) for v in (geo.get("city"), geo.get("region"), geo.get("country")) if v) or "Nội bộ / Đang xác định"
    ua = str(metadata.get("user_agent") or "—")[:120]
    session_or_dev = " | ".join(
        part
        for part in (
            f"Session: <code>{html.escape(str(metadata['session_id']))}</code>" if metadata.get("session_id") else "",
            f"Device: <code>{html.escape(str(metadata['device_id']))}</code>" if metadata.get("device_id") else "",
        )
        if part
    ) or "—"
    now_vn = datetime.now(_VN_TZ).strftime("%H:%M:%S %d/%m/%Y")
    fp = geo.get("fingerprint") if isinstance(geo.get("fingerprint"), dict) else {}
    tool = str(fp.get("client_tool") or "")
    lang = str(fp.get("accept_language") or "")
    ref = str(fp.get("referer") or "")
    extra_fp = ""
    if tool:
        extra_fp += f"\n• <b>Công cụ:</b> <code>{html.escape(tool)}</code>"
    if lang and lang != "unknown":
        extra_fp += f"\n• <b>Ngôn ngữ:</b> <code>{html.escape(lang[:60])}</code>"
    if ref and ref != "direct":
        extra_fp += f"\n• <b>Referer:</b> <code>{html.escape(ref[:100])}</code>"

    return (
        f"{badge}\n"
        f"<b>{html.escape(title)}</b>\n"
        f"{html.escape(message)}\n\n"
        f"• <b>Định danh:</b> {session_or_dev}\n"
        f"• <b>IP thật:</b> <code>{html.escape(ip)}</code>\n"
        f"• <b>Vị trí (GeoIP):</b> {html.escape(loc)}\n"
        f"• <b>Thiết bị:</b> <code>{html.escape(ua)}</code>"
        f"{extra_fp}\n"
        f"• <b>Thời gian:</b> {now_vn}"
    )


async def _insert_notification_row(payload: dict[str, Any]) -> dict[str, Any] | None:
    """Insert notification into Supabase table."""
    try:
        supabase = get_supabase_client()
        result = supabase.table("notifications").insert(payload).execute()
        return result.data[0] if result.data else None
    except Exception as exc:
        logger.error("Failed to create in-app notification: %s", exc)
        return None


async def create_alert(
    project_id: str | None,
    severity: str,
    title: str,
    message: str,
    metadata: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    """Persist alert to Supabase `notifications` and send to Telegram in parallel."""
    normalized_severity = severity.upper()
    if normalized_severity not in ("WARNING", "CRITICAL"):
        normalized_severity = "WARNING"

    meta = metadata or {}
    payload: dict[str, Any] = {
        "project_id": project_id,
        "severity": normalized_severity,
        "title": title,
        "message": message,
        "metadata": meta,
        "is_read": False,
    }

    tg_text = _format_telegram_alert(normalized_severity, title, message, meta)
    db_res, _ = await asyncio.gather(
        _insert_notification_row(payload),
        send_telegram_message(tg_text, project_id=project_id),
        return_exceptions=True,
    )
    return db_res if isinstance(db_res, dict) else None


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
    """Create a clear Vietnamese WARNING notification when a session is trapped."""
    truncated = prompt_preview[:140] + ("..." if len(prompt_preview) > 140 else "")
    attack_vi = _ATTACK_LABELS_VI.get(attack_type, "Hành vi đáng ngờ")
    source_vi = _SOURCE_LABELS_VI.get(detection_source, "Hệ thống bảo vệ")

    title = f"[{project_name}] {attack_vi}"
    message = (
        f"Phiên {session_id} đã bị chuyển sang bẫy Honeypot ({source_vi}). "
        f"Nội dung: \"{truncated}\""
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
    event_kind: str = "downloaded",
    screen: str | None = None,
    triggered_at: str | None = None,
) -> dict[str, Any] | None:
    """Create a CRITICAL notification when an attacker downloads or opens a Canary Token."""
    geo = geo or {}
    location = ", ".join(
        str(v) for v in (geo.get("city"), geo.get("region"), geo.get("country")) if v
    )
    loc_text = f" tại {location}" if location else ""

    if event_kind == "opened":
        title = "🔥 CANARY MỞ TỆP: Hacker vừa mở báo cáo giả!"
        screen_part = f" • Màn hình: {screen}" if screen else ""
        message = (
            f"[{project_name}] Tệp mồi {token_value} vừa được mở từ IP {client_ip}{loc_text}"
            f"{screen_part} • Thiết bị: {user_agent[:100]}"
        )
    elif event_kind == "api_key_used":
        title = "🚨 Hacker đã sử dụng khóa API mồi nhử!"
        message = (
            f"[{project_name}] Đã phát hiện truy cập bằng khóa giả {token_value} từ IP {client_ip}{loc_text}."
        )
    else:
        title = "🚨 Hacker đã tải tệp mồi nhử!"
        message = (
            f"[{project_name}] Kẻ tấn công đã bấm tải tệp mồi {token_value} từ IP {client_ip}{loc_text}."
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
            "event_kind": event_kind,
            "screen": screen,
            "triggered_at": triggered_at,
        },
    )


async def notify_device_banned(
    project_id: str | None,
    project_name: str,
    session_id: str | None,
    device_id: str,
    client_ip: str = "unknown",
    user_agent: str = "unknown",
    reason: str = "AUTO_BAN",
) -> dict[str, Any] | None:
    """Create a CRITICAL notification when an attacker device is permanently banned."""
    title = "🔒 ĐÃ KHÓA THIẾT BỊ: Đã chặn vĩnh viễn thiết bị tấn công!"
    message = (
        f"[{project_name}] Thiết bị {device_id} (IP: {client_ip}) đã bị khóa vĩnh viễn "
        f"do vượt ngưỡng tấn công ({reason})."
    )
    return await create_alert(
        project_id=project_id,
        severity="CRITICAL",
        title=title,
        message=message,
        metadata={
            "ip": client_ip,
            "geo": {},
            "user_agent": user_agent,
            "session_id": session_id,
            "device_id": device_id,
            "reason": reason,
            "event_kind": "device_banned",
        },
    )

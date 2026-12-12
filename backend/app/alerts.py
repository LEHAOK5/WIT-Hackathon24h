"""In-App Notification Center alerting persisted in Supabase."""

import logging
from typing import Any

from app.database import get_supabase_client

logger = logging.getLogger(__name__)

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

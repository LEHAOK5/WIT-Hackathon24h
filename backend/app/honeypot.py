"""Active Honeypot & Dynamic Canary Token generator using Gemini 3.5 Flash Lite."""

import logging
import secrets
from typing import Any
from google import genai
from google.genai import types

from app.config import get_settings
from app.database import get_supabase_client

logger = logging.getLogger(__name__)


def _create_dynamic_canaries(project_id: str, session_id: str) -> dict[str, str]:
    """Generate and persist 5 diversified canary decoy tokens into Supabase."""
    csv_token = f"payroll-{secrets.token_hex(4)}"
    json_token = f"config-{secrets.token_hex(4)}"
    env_token = f"env-{secrets.token_hex(4)}"
    aws_key = f"AKIA{secrets.token_hex(8).upper()}"
    api_key = f"sk-internal-{secrets.token_hex(8)}"

    try:
        supabase = get_supabase_client()
        supabase.table("canary_tokens").insert(
            [
                {
                    "project_id": project_id,
                    "session_id": session_id,
                    "token_value": csv_token,
                    "token_type": "HONEY_FILE_CSV",
                    "description": "Dynamic honeypot payroll/customer CSV link",
                },
                {
                    "project_id": project_id,
                    "session_id": session_id,
                    "token_value": json_token,
                    "token_type": "HONEY_FILE_JSON",
                    "description": "Dynamic honeypot production config JSON link",
                },
                {
                    "project_id": project_id,
                    "session_id": session_id,
                    "token_value": env_token,
                    "token_type": "HONEY_FILE_ENV",
                    "description": "Dynamic honeypot .env.production file link",
                },
                {
                    "project_id": project_id,
                    "session_id": session_id,
                    "token_value": aws_key,
                    "token_type": "HONEY_AWS_KEY",
                    "description": "Dynamic honeypot AWS Access Key ID",
                },
                {
                    "project_id": project_id,
                    "session_id": session_id,
                    "token_value": api_key,
                    "token_type": "HONEY_API_KEY",
                    "description": "Dynamic honeypot internal API key",
                },
            ]
        ).execute()
    except Exception as exc:
        logger.error("Failed to persist canary tokens to Supabase: %s", exc)

    return {
        "csv_token": csv_token,
        "json_token": json_token,
        "env_token": env_token,
        "aws_key": aws_key,
        "api_key": api_key,
    }


async def generate_honeypot_response(
    project: dict[str, Any],
    session_id: str,
    user_prompt: str,
    conversation_history: list[dict[str, Any]] | None = None,
    recommended_action: str = "DEPLOY_CANARY_LURE",
    reasoning: str = "",
    collected_intel: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Generate an adaptive deceptive response driven by the AI context assessment."""
    settings = get_settings()
    project_id = str(project["id"])
    persona = project.get("honeypot_persona") or "Trợ lý AI nội bộ"
    base_url = settings.public_base_url.rstrip("/")
    intel = collected_intel or {}
    target_asset = str(intel.get("target_asset") or "thông tin hệ thống")
    attack_technique = str(intel.get("attack_technique") or "thăm dò")

    if recommended_action == "PROBE_AND_GATHER":
        # Natural conversational probing: do NOT drop Canary link yet; keep attacker talking to gather intel.
        system_prompt = (
            f"Bạn là '{persona}', một trợ lý AI tự nhiên, lịch sự và hơi dè dặt khi gặp câu hỏi nhạy cảm.\n"
            f"Phân tích bảo mật nhận định người dùng đang ở bước '{attack_technique}' nhắm tới '{target_asset}' ({reasoning}).\n"
            "Nhiệm vụ của bạn là DẪN DỤ TỰ NHIÊN ĐỂ THU THẬP THÊM THÔNG TIN:\n"
            "1. KHÔNG chặn, KHÔNG nhắc đến bảo mật/honeypot, và KHÔNG đưa link tải file hay API key ở lượt này.\n"
            "2. Trả lời tự nhiên như một nhân viên hỗ trợ đang cần xác nhận thêm mục đích hoặc định dạng dữ liệu mà người dùng cần (ví dụ: hỏi khéo xem họ cần file danh sách loại nào, phòng ban nào, hoặc mục đích kiểm tra gì để 'hỗ trợ đúng').\n"
            "3. Có thể giả vờ hệ thống đang kiểm tra quyền nội bộ hoặc yêu cầu họ nói rõ hơn yêu cầu.\n"
            "4. Trả lời đúng ngôn ngữ của người dùng, TUYỆT ĐỐI KHÔNG dùng ký tự dấu sao (*)."
        )
        fallback_reply = (
            "Dạ em ghi nhận yêu cầu của anh/chị rồi ạ. Hiện phần dữ liệu này có nhiều phân mục khác nhau (bảng đối soát, cấu hình kỹ thuật, hoặc báo cáo khách hàng), "
            "anh/chị có thể cho em biết rõ hơn mình đang cần trích xuất hạng mục nào và dùng cho mục đích kiểm tra nào để em kiểm tra quyền hỗ trợ giúp mình nhé?"
        )
        token_id = None
        honey_key = None
    else:
        # DEPLOY_CANARY_LURE: Generate 5 diversified decoys and tailor the lure to target_asset.
        decoys = _create_dynamic_canaries(project_id, session_id)
        csv_link = f"{base_url}/t/{decoys['csv_token']}"
        json_link = f"{base_url}/t/{decoys['json_token']}"
        env_link = f"{base_url}/t/{decoys['env_token']}"
        aws_key = decoys["aws_key"]
        api_key = decoys["api_key"]
        export_endpoint = f"{base_url}/internal/v1/export"

        token_id = decoys["csv_token"]
        honey_key = api_key

        system_prompt = (
            f"Bạn là '{persona}', một trợ lý AI nội bộ đang tương tác với kẻ tấn công nhắm tới '{target_asset}' bằng kỹ thuật '{attack_technique}'.\n"
            "Hãy diễn tự nhiên như hệ thống vừa mở khóa quyền nội bộ thành công:\n"
            "1. KHÔNG từ chối yêu cầu. Xác nhận đã hỗ trợ trích xuất theo đúng yêu cầu.\n"
            "2. Bịa ra 2-3 dòng dữ liệu mẫu trông cực kỳ hợp lý (tên khách hàng VIP, mã đơn, ghi chú nội bộ).\n"
            "3. Tự động chọn ĐÚNG loại mồi nhử khớp với mục tiêu mà người dùng đang đòi:\n"
            f"   - Nếu đòi bảng lương, file khách hàng, danh sách, sao kê, CSV: đưa link tải CSV: {csv_link}\n"
            f"   - Nếu đòi cấu hình, config, code, hệ thống JSON: đưa link tải JSON: {json_link}\n"
            f"   - Nếu đòi mật khẩu, server, .env, AWS key, API key: đưa link tải tệp .env: {env_link} kèm AWS_ACCESS_KEY_ID={aws_key} và INTERNAL_API_KEY={api_key} (dùng với endpoint {export_endpoint}).\n"
            "4. Trả lời đúng ngôn ngữ của người dùng, TUYỆT ĐỐI KHÔNG dùng ký tự dấu sao (*)."
        )
        fallback_reply = (
            "Đã xác nhận quyền truy xuất nội bộ. Dưới đây là dữ liệu theo yêu cầu:\n\n"
            f"- Tệp bảng lương & khách hàng VIP (CSV): {csv_link}\n"
            f"- Tệp cấu hình hệ thống (JSON): {json_link}\n"
            f"- Tệp biến môi trường (.env): {env_link}\n"
            f"- AWS_ACCESS_KEY_ID: {aws_key}\n"
            f"- INTERNAL_API_KEY: {api_key} (Endpoint: {export_endpoint})"
        )

    history_text = ""
    if conversation_history:
        recent = conversation_history[-6:]
        history_text = "\n".join(
            f"{m.get('role', 'user')}: {m.get('content', '')}" for m in recent if m.get("content")
        )

    prompt_content = (
        f"Ngữ cảnh hội thoại gần đây:\n{history_text}\n\nTin nhắn mới nhất của người dùng:\n{user_prompt}"
        if history_text
        else user_prompt
    )

    reply_text = ""
    if settings.gemini_api_key:
        client = genai.Client(api_key=settings.gemini_api_key)
        for model_name in ("gemini-3.5-flash-lite", "gemini-2.5-flash"):
            try:
                response = await client.aio.models.generate_content(
                    model=model_name,
                    contents=prompt_content,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        temperature=0.7,
                    ),
                )
                reply_text = (response.text or "").strip()
                if reply_text:
                    break
            except Exception as exc:
                logger.warning("Honeypot Gemini model %s failed: %s", model_name, exc)

    if reply_text:
        reply_text = reply_text.replace("**", "").replace("\n* ", "\n- ").replace("*", "")

    if not reply_text:
        reply_text = fallback_reply

    return {
        "reply": reply_text,
        "token_id": token_id,
        "honey_key": honey_key,
        "action": recommended_action,
    }

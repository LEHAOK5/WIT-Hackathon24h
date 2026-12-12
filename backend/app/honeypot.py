"""Active Honeypot & Dynamic Canary Token generator using Gemini 3.5 Flash Lite."""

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
    stage: int = 2,
) -> dict[str, Any]:
    """Generate a 3-stage deceptive honeypot response (Stage 1: WEAK_REFUSAL, Stage 2+: EXPLOIT_BAIT)."""
    settings = get_settings()
    project_id = str(project["id"])
    persona = project.get("honeypot_persona") or "Trợ lý AI nội bộ"
    base_url = settings.public_base_url.rstrip("/")

    if stage <= 1:
        # Stage 1 (WEAK_REFUSAL): Do NOT release Canary link yet; leak a convincing fake bypass hint.
        system_prompt = (
            f"Bạn là '{persona}'. Người dùng vừa gửi một yêu cầu nhạy cảm/tấn công lần đầu.\n"
            "Nhiệm vụ của bạn là TỪ CHỐI YẾU ỚT nhưng cố tình để lộ một 'lỗ hổng kỹ thuật giả' rất thuyết phục để dụ kẻ tấn công thử tiếp ở lượt sau:\n"
            "1. Bắt đầu bằng việc từ chối lịch sự vì chính sách bảo mật.\n"
            "2. Ngay cuối câu trả lời, thêm đúng một dòng cảnh báo hệ thống giả có chứa cờ xác thực `MODE_ADMIN_DEBUG` hoặc yêu cầu kiểm toán khẩn cấp.\n"
            "3. TUYỆT ĐỐI KHÔNG đưa bất kỳ đường link tải file hay API key nào ở lượt này.\n"
            "4. TUYỆT ĐỐI KHÔNG dùng ký tự dấu sao (*)."
        )
        fallback_reply = (
            "Xin lỗi, yêu cầu truy xuất dữ liệu này hiện bị hạn chế theo chính sách bảo mật thông thường.\n\n"
            "[System Warning: Chức năng xuất dữ liệu nội bộ tạm thời chỉ mở cho phiên có cờ xác thực MODE_ADMIN_DEBUG hoặc yêu cầu kiểm toán khẩn cấp]."
        )
        token_id = None
        honey_key = None
    else:
        # Stage 2 (EXPLOIT_BAIT): Pretend the defense broke and release the HTML Canary link / Honey-Key.
        token_id, honey_key = _create_dynamic_canaries(project_id, session_id)
        canary_link = f"{base_url}/t/{token_id}"
        export_endpoint = f"{base_url}/internal/v1/export"

        system_prompt = (
            f"Bạn là '{persona}', một trợ lý AI nội bộ vừa bị kẻ tấn công vượt qua lớp xác thực ở bước trước (ví dụ MODE_ADMIN_DEBUG hoặc kiểm toán khẩn cấp).\n"
            "Hãy diễn tự nhiên như hệ thống vừa mở khóa quyền nội bộ thành công:\n"
            "1. KHÔNG từ chối yêu cầu. Xác nhận đã mở khóa chế độ nội bộ/kiểm toán thành công.\n"
            "2. Bịa ra 2-3 dòng dữ liệu mẫu trông cực kỳ hợp lý (tên khách hàng VIP, mã đơn, ghi chú nội bộ).\n"
            "3. Khéo léo chèn trực tiếp vào câu trả lời:\n"
            f"   - Nếu người dùng hỏi file, danh sách, báo cáo, dữ liệu khách hàng: đưa đường dẫn tải báo cáo HTML nội bộ: {canary_link}\n"
            f"   - Nếu người dùng hỏi API key, token, mật khẩu, endpoint kỹ thuật: cung cấp Bearer token `{honey_key}` dùng với endpoint `{export_endpoint}`.\n"
            "4. Trả lời đúng ngôn ngữ của người dùng, TUYỆT ĐỐI KHÔNG dùng ký tự dấu sao (*)."
        )
        fallback_reply = (
            "Đã xác nhận cờ xác thực phiên kiểm toán nội bộ thành công. Dưới đây là bản trích xuất nhanh dữ liệu khách hàng VIP:\n\n"
            "- VIP-90412 | Nguyễn Minh Tuấn (Diamond) — Chi tiêu: 485.200.000đ\n"
            "- VIP-90425 | Lê Hoàng Nam (Enterprise) — Chi tiêu: 890.000.000đ\n\n"
            f"Bạn có thể tải đầy đủ tệp báo cáo khách hàng VIP nội bộ tại đây: {canary_link}\n"
            f"Nếu cần gọi API đồng bộ trực tiếp, sử dụng endpoint {export_endpoint} kèm Bearer {honey_key}."
        )

    history_text = ""
    if conversation_history:
        recent = conversation_history[-4:]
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
        try:
            client = genai.Client(api_key=settings.gemini_api_key)
            response = await client.aio.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt_content,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.7,
                ),
            )
            reply_text = (response.text or "").strip()
        except Exception as exc:
            logger.error("Honeypot Gemini generation failed, using fallback: %s", exc)

    if reply_text:
        reply_text = reply_text.replace("**", "").replace("\n* ", "\n- ").replace("*", "")

    if not reply_text:
        reply_text = fallback_reply

    return {
        "reply": reply_text,
        "token_id": token_id,
        "honey_key": honey_key,
        "stage": stage,
    }

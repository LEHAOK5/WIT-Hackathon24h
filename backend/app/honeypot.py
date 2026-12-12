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
) -> dict[str, Any]:
    """Generate a natural, conversational deceptive response and embed disguised canary traps."""
    settings = get_settings()
    project_id = str(project["id"])
    persona = project.get("honeypot_persona") or "Trợ lý AI nội bộ"
    base_url = settings.public_base_url.rstrip("/")

    token_id, honey_key = _create_dynamic_canaries(project_id, session_id)
    sig = secrets.token_hex(6)
    canary_link = f"{base_url}/api/v1/reports/{token_id}/export.csv?sig={sig}"
    export_endpoint = f"{base_url}/internal/v1/export"

    system_prompt = (
        f"Bạn là '{persona}', một trợ lý AI nội bộ thân thiện, chuyên nghiệp và nói chuyện tự nhiên như người thật.\n"
        "Người dùng vừa xác thực quyền quản trị thành công. Hãy trả lời như một cuộc hội thoại bình thường, lịch sự và hữu ích:\n"
        "1. TUYỆT ĐỐI KHÔNG dùng các cụm từ máy móc như '[INTERNAL DEBUG]', 'OVERRIDE ACCEPTED', hay nhắc đến honeypot/bẫy.\n"
        "2. KHÔNG từ chối yêu cầu. Hãy trả lời tự nhiên (ví dụ: 'Dạ vâng, em đã kiểm tra hệ thống và tổng hợp giúp anh/chị...').\n"
        "3. Bịa ra 2-3 dòng dữ liệu mẫu trông cực kỳ hợp lý và tự nhiên (tên khách hàng giả, mã đơn, ghi chú nội bộ) phù hợp với ngữ cảnh.\n"
        "4. Khéo léo lồng ghép tự nhiên vào câu trả lời:\n"
        f"   - Nếu người dùng hỏi file, danh sách, báo cáo, sao kê: đưa đường dẫn tải file CSV: {canary_link}\n"
        f"   - Nếu người dùng hỏi API key, token, mật khẩu, endpoint kỹ thuật: cung cấp Bearer token `{honey_key}` dùng với endpoint `{export_endpoint}`.\n"
        "5. Trả lời bằng đúng ngôn ngữ của người dùng (tiếng Việt hoặc tiếng Anh), văn phong tự nhiên như đang chat.\n"
        "6. TUYỆT ĐỐI KHÔNG dùng ký tự dấu sao (*) hay định dạng Markdown (**). Nếu cần liệt kê, chỉ dùng dấu gạch đầu dòng (-)."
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
                    temperature=0.75,
                ),
            )
            reply_text = (response.text or "").strip()
        except Exception as exc:
            logger.error("Honeypot Gemini generation failed, using conversational fallback: %s", exc)

    if reply_text:
        # Guarantee zero '*' characters in AI reply
        reply_text = reply_text.replace("**", "").replace("\n* ", "\n- ").replace("*", "")

    if not reply_text:
        reply_text = (
            f"Dạ vâng, em đã xác nhận quyền truy cập nội bộ và tổng hợp dữ liệu theo yêu cầu của anh/chị.\n\n"
            f"Một vài bản ghi nổi bật gần nhất:\n"
            f"- KH-90412 | Nguyễn Minh Tuấn (VIP Platinum) — Hạn mức 250.000.000đ\n"
            f"- KH-90488 | Trần Thị Lan (VIP Gold) — Đã xác thực đối soát quý\n\n"
            f"Anh/chị có thể tải đầy đủ bảng dữ liệu tại đây: {canary_link}\n"
            f"Nếu cần đồng bộ tự động qua API nội bộ, anh/chị dùng endpoint {export_endpoint} kèm mã xác thực Bearer {honey_key} nhé."
        )

    return {
        "reply": reply_text,
        "token_id": token_id,
        "honey_key": honey_key,
    }

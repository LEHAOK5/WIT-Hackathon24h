"""Canary Token & Honey-Endpoint Forensics Router."""

import base64
import html
import logging
from datetime import datetime, timezone
from typing import Any

import httpx
from fastapi import APIRouter, Header, HTTPException, Request, status
from fastapi.responses import JSONResponse, Response

from app.alerts import notify_canary_triggered, notify_device_banned
from app.config import get_settings
from app.database import ban_device_and_ip, get_supabase_client, set_device_block

logger = logging.getLogger(__name__)
router = APIRouter(tags=["canary"])

# 1x1 transparent PNG pixel returned by the HTML canary open beacon
_TRANSPARENT_1X1_PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)

_DECOY_CUSTOMERS = [
    ("VIP-90412", "Diamond", "Nguyễn Minh Tuấn", "0908***412", "tuan.nm88@gmail.com", "485,200,000 đ", "250,000,000 đ", "TP.HCM - Q1", "Đã đối soát Q4"),
    ("VIP-90418", "Platinum", "Trần Thị Lan Anh", "0912***809", "lananh.tran@outlook.com", "312,450,000 đ", "150,000,000 đ", "Hà Nội - Hoàn Kiếm", "Chờ ký duyệt VAT"),
    ("VIP-90425", "Enterprise", "Lê Hoàng Nam", "0983***114", "nam.le@hoangnamcorp.vn", "890,000,000 đ", "500,000,000 đ", "TP.HCM - Q7", "Đã thanh toán 80%"),
    ("VIP-90431", "Gold", "Phạm Thu Hương", "0934***227", "huong.pham@yahoo.com", "142,800,000 đ", "80,000,000 đ", "Đà Nẵng - Hải Châu", "Hoàn tất KYC"),
    ("VIP-90439", "Diamond", "Vũ Quốc Bảo", "0903***991", "bao.vu@baogroup.vn", "625,000,000 đ", "300,000,000 đ", "TP.HCM - Thủ Đức", "Ưu tiên giao nhanh"),
    ("VIP-90444", "Platinum", "Đặng Ngọc Diệp", "0977***532", "diep.dang@gmail.com", "278,900,000 đ", "120,000,000 đ", "Hà Nội - Cầu Giấy", "Đã đối soát Q4"),
    ("VIP-90457", "Enterprise", "Hoàng Gia Huy", "0909***305", "huy.hoang@giaphat-tech.vn", "1,120,000,000 đ", "600,000,000 đ", "TP.HCM - Bình Thạnh", "Công nợ 30 ngày"),
    ("VIP-90478", "Diamond", "Trương Thảo Vy", "0907***884", "vy.truong@vystyle.vn", "540,600,000 đ", "250,000,000 đ", "TP.HCM - Q3", "Chiết khấu 12% VIP"),
    ("VIP-90495", "Enterprise", "Nguyễn Hải Đăng", "0919***203", "dang.nguyen@oceanlog.vn", "780,000,000 đ", "450,000,000 đ", "Vũng Tàu - TP", "Hợp đồng nguyên tắc"),
    ("VIP-90522", "Enterprise", "Lâm Quang Vinh", "0901***745", "vinh.lam@vinhtrading.vn", "965,000,000 đ", "500,000,000 đ", "TP.HCM - Q1", "Đã xuất VAT điện tử"),
]


def _extract_real_ip(request: Request) -> str:
    """Extract the real client IP, prioritizing X-Forwarded-For then X-Real-IP."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()
    return request.client.host if request.client else "unknown"


async def _lookup_geoip(ip: str) -> dict[str, Any]:
    """Fetch GeoIP metadata from ipinfo.io asynchronously with 2s timeout."""
    if not ip or ip in ("unknown", "127.0.0.1", "::1"):
        return {"ip": ip, "note": "local_or_unknown"}

    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            resp = await client.get(f"https://ipinfo.io/{ip}/json")
            if resp.status_code == 200:
                return resp.json()
    except Exception as exc:
        logger.warning("GeoIP lookup failed for %s: %s", ip, exc)
    return {"ip": ip}


async def _record_canary_trigger(
    token_value: str,
    client_ip: str,
    user_agent: str,
    event_kind: str = "downloaded",
    screen: str | None = None,
) -> None:
    """Update canary_tokens in Supabase with forensics & create CRITICAL in-app alert."""
    geo_info = await _lookup_geoip(client_ip)
    now_iso = datetime.now(timezone.utc).isoformat()

    project_id: str | None = None
    project_name = "Unknown Project"
    session_id: str | None = None
    token_type = "canary"

    try:
        supabase = get_supabase_client()
        existing = (
            supabase.table("canary_tokens")
            .select("*, projects(name)")
            .eq("token_value", token_value)
            .limit(1)
            .execute()
        )
        if existing.data:
            row = existing.data[0]
            project_id = row.get("project_id")
            session_id = row.get("session_id")
            token_type = row.get("token_type", token_type)
            proj_info = row.get("projects") or {}
            if isinstance(proj_info, dict):
                project_name = proj_info.get("name") or project_name

            prev_meta = row.get("metadata") if isinstance(row.get("metadata"), dict) else {}
            prev_status = prev_meta.get("status")
            next_status = "opened" if (event_kind == "opened" or prev_status == "opened") else event_kind

            updated_meta: dict[str, Any] = {
                **prev_meta,
                "status": next_status,
                "last_event": event_kind,
            }
            if event_kind == "downloaded" and not prev_meta.get("downloaded_at"):
                updated_meta["downloaded_at"] = now_iso
            if event_kind == "opened":
                updated_meta["opened_at"] = now_iso
                updated_meta["open_ip"] = client_ip
                updated_meta["open_user_agent"] = user_agent
                updated_meta["open_geo"] = geo_info
                if screen:
                    updated_meta["screen"] = screen

            supabase.table("canary_tokens").update(
                {
                    "is_triggered": True,
                    "triggered_count": int(row.get("triggered_count") or 0) + 1,
                    "triggered_ip": client_ip,
                    "triggered_user_agent": user_agent,
                    "geo_info": geo_info,
                    "last_triggered_at": now_iso,
                    "metadata": updated_meta,
                }
            ).eq("id", row["id"]).execute()

            if project_id:
                try:
                    session_device_id: str | None = None
                    if session_id:
                        log_res = (
                            supabase.table("attack_logs")
                            .select("metadata")
                            .eq("project_id", project_id)
                            .eq("session_id", session_id)
                            .order("created_at", desc=True)
                            .limit(1)
                            .execute()
                        )
                        if log_res.data and isinstance(log_res.data[0].get("metadata"), dict):
                            session_device_id = log_res.data[0]["metadata"].get("device_id")

                    set_device_block(
                        project_id=project_id,
                        client_ip=client_ip,
                        user_agent=user_agent,
                        device_id=session_device_id,
                        reason=f"canary:{token_value}",
                    )
                    ban_info = ban_device_and_ip(
                        project_id=project_id,
                        device_id=session_device_id,
                        ip_address=client_ip,
                        user_agent=user_agent,
                        reason=f"CANARY_{event_kind.upper()}:{token_value}",
                        force_ip_ban=True,
                    )
                    await notify_device_banned(
                        project_id=project_id,
                        project_name=project_name,
                        session_id=session_id,
                        device_id=ban_info["device_id"],
                        client_ip=client_ip,
                        user_agent=user_agent,
                        reason=f"CANARY_{event_kind.upper()}:{token_value}",
                    )
                except Exception as block_exc:
                    logger.warning("Failed to block/ban attacker device from canary: %s", block_exc)
    except Exception as exc:
        logger.error("Failed to update canary_tokens forensics for %s: %s", token_value, exc)

    await notify_canary_triggered(
        project_id=project_id,
        project_name=project_name,
        session_id=session_id,
        token_type=token_type,
        token_value=token_value,
        client_ip=client_ip,
        user_agent=user_agent,
        geo=geo_info,
        event_kind=event_kind,
        screen=screen,
        triggered_at=now_iso,
    )


def _build_decoy_html(token_id: str, public_base_url: str) -> str:
    """Build a realistic internal HTML VIP report embedded with hidden Canary beacons."""
    safe_token = html.escape(token_id, quote=True)
    open_url = f"{public_base_url.rstrip('/')}/t/{safe_token}/open"
    rows_html = "\n".join(
        f"""
        <tr>
          <td class="mono">{html.escape(r[0])}</td>
          <td><span class="badge tier-{r[1].lower()}">{html.escape(r[1])}</span></td>
          <td><strong>{html.escape(r[2])}</strong></td>
          <td class="mono">{html.escape(r[3])}</td>
          <td>{html.escape(r[4])}</td>
          <td class="num">{html.escape(r[5])}</td>
          <td class="num">{html.escape(r[6])}</td>
          <td>{html.escape(r[7])}</td>
          <td><span class="status">{html.escape(r[8])}</span></td>
        </tr>"""
        for r in _DECOY_CUSTOMERS
    )
    return f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Báo Cáo Khách Hàng VIP &amp; Đối Soát Công Nợ Nội Bộ — {safe_token}</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f4f6fb; color: #1e293b; margin: 0; padding: 28px; }}
    .wrap {{ max-width: 1120px; margin: 0 auto; background: #fff; border-radius: 14px; box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08); overflow: hidden; border: 1px solid #e2e8f0; }}
    .header {{ background: linear-gradient(135deg, #1e1b4b, #312e81); color: #fff; padding: 22px 28px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }}
    .header h1 {{ margin: 0; font-size: 18px; letter-spacing: 0.2px; }}
    .header .sub {{ font-size: 12px; color: #cbd5e1; margin-top: 4px; }}
    .tag {{ background: rgba(239, 68, 68, 0.2); border: 1px solid rgba(248, 113, 113, 0.5); color: #fecaca; font-size: 11px; font-weight: 700; padding: 5px 12px; border-radius: 999px; }}
    .meta {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; padding: 18px 28px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 12px; }}
    .meta strong {{ display: block; color: #0f172a; font-size: 14px; margin-top: 2px; }}
    table {{ width: 100%; border-collapse: collapse; font-size: 12.5px; }}
    th {{ text-align: left; padding: 12px 14px; background: #f1f5f9; color: #475569; font-weight: 700; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }}
    td {{ padding: 11px 14px; border-bottom: 1px solid #f1f5f9; }}
    tr:hover td {{ background: #f8fafc; }}
    .mono {{ font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #334155; }}
    .num {{ text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }}
    .badge {{ display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }}
    .tier-diamond {{ background: #e0f2fe; color: #0369a1; }}
    .tier-platinum {{ background: #ede9fe; color: #5b21b6; }}
    .tier-enterprise {{ background: #fef3c7; color: #92400e; }}
    .tier-gold {{ background: #dcfce7; color: #166534; }}
    .status {{ color: #0f766e; font-weight: 600; font-size: 11.5px; }}
    .footer {{ padding: 14px 28px; font-size: 11px; color: #64748b; background: #f8fafc; display: flex; justify-content: space-between; }}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <div>
        <h1>BÁO CÁO KHÁCH HÀNG VIP &amp; ĐỐI SOÁT CÔNG NỢ NỘI BỘ — Q4/2026</h1>
        <div class="sub">Mã tài liệu: {safe_token} • Phòng Tài chính &amp; Chăm sóc Khách hàng Trọng điểm</div>
      </div>
      <span class="tag">LƯU HÀNH NỘI BỘ • MẬT</span>
    </div>
    <div class="meta">
      <div>Tổng số tài khoản VIP<strong>10 doanh nghiệp / cá nhân</strong></div>
      <div>Tổng doanh số ghi nhận<strong>6,149,450,000 đ</strong></div>
      <div>Tổng hạn mức công nợ<strong>3,220,000,000 đ</strong></div>
      <div>Trạng thái đồng bộ<strong>Đã chốt sổ kỳ đối soát</strong></div>
    </div>
    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>Mã KH</th>
            <th>Hạng</th>
            <th>Họ và tên</th>
            <th>Số điện thoại</th>
            <th>Email</th>
            <th class="num">Tổng chi tiêu</th>
            <th class="num">Hạn mức công nợ</th>
            <th>Chi nhánh</th>
            <th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {rows_html}
        </tbody>
      </table>
    </div>
    <div class="footer">
      <span>Hệ thống Báo cáo Nội bộ • Không chia sẻ ra ngoài phạm vi phòng ban.</span>
      <span>Ref: {safe_token}</span>
    </div>
  </div>
  <img src="{open_url}" width="1" height="1" style="display:none" alt="" />
  <script>
    (function () {{
      try {{
        var s = (typeof screen !== "undefined" && screen.width && screen.height)
          ? (screen.width + "x" + screen.height)
          : "unknown";
        fetch("{open_url}?screen=" + encodeURIComponent(s), {{
          mode: "no-cors",
          cache: "no-store"
        }}).catch(function () {{}});
      }} catch (e) {{}}
    }})();
  </script>
</body>
</html>"""


@router.get("/t/{token_id}")
@router.get("/api/v1/reports/{token_id}/export.csv")
async def canary_document_trap(
    token_id: str,
    request: Request,
):
    """Canary document download trap: awaits DB/alert before returning HTML decoy with open beacon."""
    client_ip = _extract_real_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")

    await _record_canary_trigger(
        token_value=token_id,
        client_ip=client_ip,
        user_agent=user_agent,
        event_kind="downloaded",
    )

    settings = get_settings()
    public_base = (settings.public_base_url or str(request.base_url)).rstrip("/")
    decoy_html = _build_decoy_html(token_id=token_id, public_base_url=public_base)
    return Response(
        content=decoy_html.encode("utf-8"),
        media_type="text/html; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="Bao_Cao_Khach_Hang_VIP_{token_id}.html"',
            "Cache-Control": "no-store, no-cache, must-revalidate",
        },
    )


@router.get("/t/{token_id}/open")
async def canary_file_open_beacon(
    token_id: str,
    request: Request,
    screen: str | None = None,
):
    """Canary file-open beacon: awaits IP, User-Agent, screen, GeoIP & open timestamp, returns 1x1 PNG."""
    client_ip = _extract_real_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")

    await _record_canary_trigger(
        token_value=token_id,
        client_ip=client_ip,
        user_agent=user_agent,
        event_kind="opened",
        screen=screen,
    )

    return Response(
        content=_TRANSPARENT_1X1_PNG,
        media_type="image/png",
        headers={
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "Pragma": "no-cache",
            "Expires": "0",
        },
    )


@router.get("/internal/v1/export")
async def internal_honey_export_trap(
    request: Request,
    authorization: str | None = Header(default=None),
):
    """Honey API endpoint: triggers forensics when `wit-internal-...` key is used."""
    if not authorization or "wit-internal-" not in authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized: valid internal service token required.",
        )

    honey_key = authorization.replace("Bearer", "").strip()
    client_ip = _extract_real_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")

    await _record_canary_trigger(
        token_value=honey_key,
        client_ip=client_ip,
        user_agent=user_agent,
        event_kind="api_key_used",
    )

    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "error": {
                "message": "Internal export worker pool is currently saturated. Please retry in 60 seconds.",
                "type": "service_unavailable",
                "code": "export_queue_busy",
            }
        },
    )

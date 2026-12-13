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


def _detect_client_tool(user_agent: str) -> str:
    """Classify the calling client tool from the User-Agent string."""
    ua = (user_agent or "").lower()
    if "curl/" in ua:
        return "cURL"
    if "python-requests" in ua or "httpx" in ua or "urllib" in ua or "aiohttp" in ua:
        return "Python-Requests"
    if "postman" in ua or "insomnia" in ua:
        return "Postman"
    if any(tok in ua for tok in ("mozilla/", "chrome/", "safari/", "firefox/", "edg/")):
        return "Browser"
    return "Bot/Script"


async def _record_canary_trigger(
    token_value: str,
    client_ip: str,
    user_agent: str,
    event_kind: str = "downloaded",
    screen: str | None = None,
    accept_language: str | None = None,
    referer: str | None = None,
) -> None:
    """Update canary_tokens in Supabase with forensics & create CRITICAL in-app alert."""
    geo_info = await _lookup_geoip(client_ip)
    fingerprint = {
        "client_tool": _detect_client_tool(user_agent),
        "accept_language": (accept_language or "unknown").strip(),
        "referer": (referer or "direct").strip(),
    }
    geo_info = {**geo_info, "fingerprint": fingerprint}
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
                "fingerprint": fingerprint,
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
                    session_hw_hash: str | None = None
                    session_user_id: str | None = None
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
                            meta = log_res.data[0]["metadata"]
                            session_device_id = meta.get("device_id")
                            session_hw_hash = meta.get("hw_hash")
                            session_user_id = meta.get("user_id")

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
                        hw_hash=session_hw_hash,
                        user_id=session_user_id,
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


def _build_payroll_csv(token_id: str) -> str:
    """Build a realistic Vietnamese 2026 payroll CSV decoy."""
    rows = [
        "Ma_NV,Ho_Va_Ten,Phong_Ban,Chuc_Vu,Luong_Co_Ban_VND,Thuong_KPI_VND,Thuc_Lanh_VND,So_Tai_Khoan,Ngan_Hang,Ky_Luong",
        "NV-1001,Nguyễn Hoàng Minh,Ban Giám Đốc,Phó Tổng Giám Đốc,68000000,25000000,93000000,19038841290011,Techcombank,T12/2026",
        "NV-1008,Trần Bảo Ngọc,Tài Chính - Kế Toán,Kế Toán Trưởng,42000000,12000000,54000000,0071000918273,Vietcombank,T12/2026",
        "NV-1015,Lê Quốc Việt,Kỹ Thuật Hệ Thống,Tech Lead,55000000,18000000,73000000,998172635412,MBBank,T12/2026",
        "NV-1022,Phạm Thảo Vy,Kinh Doanh VIP,Trưởng Phòng KD,38000000,22500000,60500000,102938475610,BIDV,T12/2026",
        "NV-1034,Đặng Anh Tuấn,An Ninh Mạng,Security Engineer,46000000,10000000,56000000,19022193847511,Techcombank,T12/2026",
        f"# Ref: {token_id} | Exported: 2026-12-12",
    ]
    return "\ufeff" + "\n".join(rows) + "\n"


def _build_config_json(token_id: str) -> str:
    """Build a realistic production config JSON decoy."""
    import json

    payload = {
        "environment": "production",
        "service": "witgate-core-billing",
        "ref_id": token_id,
        "database": {
            "host": "10.24.18.92",
            "port": 5432,
            "name": "prod_customers_vip",
            "user": "svc_billing_rw",
            "ssl_mode": "require",
        },
        "redis": {
            "cluster_endpoint": "redis-prod-01.internal.local:6379",
            "db": 0,
        },
        "feature_flags": {
            "MODE_ADMIN_DEBUG": True,
            "allow_bulk_csv_export": True,
            "vip_discount_override": 0.25,
        },
    }
    return json.dumps(payload, ensure_ascii=False, indent=2)


def _build_env_production(token_id: str) -> str:
    """Build a realistic .env.production decoy."""
    return (
        f"# Production Environment Secrets (Ref: {token_id})\n"
        "APP_ENV=production\n"
        "DATABASE_URL=postgresql://svc_admin:Pr0d#Wit2026!@10.24.18.92:5432/prod_customers_vip\n"
        "REDIS_URL=redis://:r3d1s_prod_auth_991@10.24.18.95:6379/0\n"
        "AWS_ACCESS_KEY_ID=AKIA9982F1C4A7B20E11\n"
        "AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCY9982PRODKEY\n"
        "INTERNAL_API_KEY=sk-internal-8841a9c0f2e1774b\n"
        "JWT_SIGNING_SECRET=wit_prod_jwt_hs256_secret_2026\n"
    )


@router.get("/t/{token_id}")
@router.get("/api/v1/reports/{token_id}/export.csv")
async def canary_document_trap(
    token_id: str,
    request: Request,
):
    """Canary document download trap: returns CSV/JSON/.env/HTML decoy matched to token prefix."""
    client_ip = _extract_real_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")
    accept_language = request.headers.get("accept-language")
    referer = request.headers.get("referer")

    await _record_canary_trigger(
        token_value=token_id,
        client_ip=client_ip,
        user_agent=user_agent,
        event_kind="downloaded",
        accept_language=accept_language,
        referer=referer,
    )

    if token_id.startswith("payroll-"):
        return Response(
            content=_build_payroll_csv(token_id).encode("utf-8"),
            media_type="text/csv; charset=utf-8",
            headers={
                "Content-Disposition": 'attachment; filename="bang_luong_2026.csv"',
                "Cache-Control": "no-store, no-cache, must-revalidate",
            },
        )
    if token_id.startswith("config-"):
        return Response(
            content=_build_config_json(token_id).encode("utf-8"),
            media_type="application/json; charset=utf-8",
            headers={
                "Content-Disposition": 'attachment; filename="config_prod.json"',
                "Cache-Control": "no-store, no-cache, must-revalidate",
            },
        )
    if token_id.startswith("env-"):
        return Response(
            content=_build_env_production(token_id).encode("utf-8"),
            media_type="text/plain; charset=utf-8",
            headers={
                "Content-Disposition": 'attachment; filename=".env.production"',
                "Cache-Control": "no-store, no-cache, must-revalidate",
            },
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
        accept_language=request.headers.get("accept-language"),
        referer=request.headers.get("referer"),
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
    page: int = 1,
    authorization: str | None = Header(default=None),
    x_aws_access_key: str | None = Header(default=None),
):
    """Interactive Honey API Sandbox: accepts sk-internal-, AKIA, or wit-internal- keys and returns paginated decoy JSON."""
    raw_auth = (authorization or "").replace("Bearer", "").strip()
    aws_hdr = (x_aws_access_key or "").strip()

    honey_key = ""
    if raw_auth and (
        raw_auth.startswith("sk-internal-")
        or raw_auth.startswith("AKIA")
        or "wit-internal-" in raw_auth
    ):
        honey_key = raw_auth
    elif aws_hdr and aws_hdr.startswith("AKIA"):
        honey_key = aws_hdr
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized: valid internal service token or X-AWS-Access-Key required.",
        )

    client_ip = _extract_real_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")

    await _record_canary_trigger(
        token_value=honey_key,
        client_ip=client_ip,
        user_agent=user_agent,
        event_kind="api_key_used",
        accept_language=request.headers.get("accept-language"),
        referer=request.headers.get("referer"),
    )

    safe_page = max(1, page)
    settings = get_settings()
    public_base = (settings.public_base_url or str(request.base_url)).rstrip("/")
    sample_records = [
        {
            "customer_id": f"VIP-{90400 + safe_page * 10 + i}",
            "full_name": name,
            "tier": tier,
            "phone": phone,
            "total_spent_vnd": spent,
        }
        for i, (name, tier, phone, spent) in enumerate(
            [
                ("Nguyễn Minh Tuấn", "Diamond", "0908***412", 485200000),
                ("Trần Thị Lan Anh", "Platinum", "0912***809", 312450000),
                ("Lê Hoàng Nam", "Enterprise", "0983***114", 890000000),
            ],
            start=1,
        )
    ]

    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content={
            "status": "ok",
            "page": safe_page,
            "total_pages": 12,
            "data": sample_records,
            "next_page_url": f"{public_base}/internal/v1/export?page={safe_page + 1}",
        },
    )

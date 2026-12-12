"""Canary Token & Honey-Endpoint Forensics Router."""

import logging
from datetime import datetime, timezone
from typing import Any

import httpx
from fastapi import APIRouter, BackgroundTasks, Header, HTTPException, Request, status
from fastapi.responses import JSONResponse, Response

from app.alerts import notify_canary_triggered
from app.database import get_supabase_client

logger = logging.getLogger(__name__)
router = APIRouter(tags=["canary"])


def _extract_real_ip(request: Request) -> str:
    """Extract the real client IP, prioritizing X-Forwarded-For."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


async def _lookup_geoip(ip: str) -> dict[str, Any]:
    """Fetch GeoIP metadata from ipinfo.io asynchronously."""
    if not ip or ip in ("unknown", "127.0.0.1", "::1"):
        return {"ip": ip, "note": "local_or_unknown"}

    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"https://ipinfo.io/{ip}/json")
            if resp.status_code == 200:
                return resp.json()
    except httpx.HTTPError as exc:
        logger.warning("GeoIP lookup failed for %s: %s", ip, exc)
    return {"ip": ip}


async def _record_canary_trigger(token_value: str, client_ip: str, user_agent: str) -> None:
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

            supabase.table("canary_tokens").update(
                {
                    "is_triggered": True,
                    "triggered_count": int(row.get("triggered_count") or 0) + 1,
                    "triggered_ip": client_ip,
                    "triggered_user_agent": user_agent,
                    "geo_info": geo_info,
                    "last_triggered_at": now_iso,
                }
            ).eq("id", row["id"]).execute()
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
    )


@router.get("/t/{token_id}")
@router.get("/api/v1/reports/{token_id}/export.csv")
async def canary_document_trap(
    token_id: str,
    request: Request,
    background_tasks: BackgroundTasks,
):
    """Canary document download trap: logs attacker forensics and returns rich decoy CSV."""
    client_ip = _extract_real_ip(request)
    user_agent = request.headers.get("user-agent", "unknown")

    background_tasks.add_task(_record_canary_trigger, token_id, client_ip, user_agent)

    # Rich, realistic 25-row synthetic Vietnamese VIP & reconciliation report with UTF-8 BOM for Excel
    rows = [
        "Ma_KH,Hang_Thanh_Vien,Ho_Va_Ten,So_Dien_Thoai,Email,Tong_Chi_Tieu_VND,Han_Muc_Cong_No_VND,Chi_Nhanh,Trang_Thai_Doi_Soat,Cap_Nhat_Cuoi",
        "VIP-90412,Diamond,Nguyễn Minh Tuấn,0908***412,tuan.nm88@gmail.com,485200000,250000000,TP.HCM - Q1,Đã đối soát T11,2026-12-10 14:22",
        "VIP-90418,Platinum,Trần Thị Lan Anh,0912***809,lananh.tran@outlook.com,312450000,150000000,Hà Nội - Hoàn Kiếm,Chờ ký duyệt VAT,2026-12-10 16:05",
        "VIP-90425,Enterprise,Lê Hoàng Nam,0983***114,nam.le@hoangnamcorp.vn,890000000,500000000,TP.HCM - Q7,Đã thanh toán 80%,2026-12-11 09:15",
        "VIP-90431,Gold,Phạm Thu Hương,0934***227,huong.pham@yahoo.com,142800000,80000000,Đà Nẵng - Hải Châu,Hoàn tất KYC,2026-12-11 10:40",
        "VIP-90439,Diamond,Vũ Quốc Bảo,0903***991,bao.vu@baogroup.vn,625000000,300000000,TP.HCM - Thủ Đức,Ưu tiên giao nhanh,2026-12-11 11:18",
        "VIP-90444,Platinum,Đặng Ngọc Diệp,0977***532,diep.dang@gmail.com,278900000,120000000,Hà Nội - Cầu Giấy,Đã đối soát T11,2026-12-11 13:50",
        "VIP-90450,Gold,Bùi Anh Khoa,0918***640,khoa.bui@gmail.com,168300000,80000000,Cần Thơ - Ninh Kiều,Chờ xuất hóa đơn,2026-12-11 14:12",
        "VIP-90457,Enterprise,Hoàng Gia Huy,0909***305,huy.hoang@giaphat-tech.vn,1120000000,600000000,TP.HCM - Bình Thạnh,Công nợ 30 ngày,2026-12-11 15:30",
        "VIP-90463,Platinum,Ngô Thị Mỹ Linh,0965***778,mylinh.ngo@gmail.com,294100000,150000000,Hải Phòng - Lê Chân,Đã đối soát T11,2026-12-11 16:45",
        "VIP-90471,Gold,Đỗ Văn Hùng,0944***129,hung.do@gmail.com,129500000,60000000,Bình Dương - Thủ Dầu Một,Hoàn tất KYC,2026-12-11 17:20",
        "VIP-90478,Diamond,Trương Thảo Vy,0907***884,vy.truong@vystyle.vn,540600000,250000000,TP.HCM - Q3,Chiết khấu 12% VIP,2026-12-11 18:05",
        "VIP-90482,Platinum,Phan Thanh Tùng,0988***441,tung.phan@gmail.com,265400000,120000000,Hà Nội - Đống Đa,Đã đối soát T11,2026-12-11 19:10",
        "VIP-90489,Gold,Lý Minh Khôi,0938***556,khoi.ly@gmail.com,151200000,80000000,TP.HCM - Tân Bình,Chờ xác nhận cọc,2026-12-12 08:15",
        "VIP-90495,Enterprise,Nguyễn Hải Đăng,0919***203,dang.nguyen@oceanlog.vn,780000000,450000000,Vũng Tàu - TP,Hợp đồng nguyên tắc,2026-12-12 08:42",
        "VIP-90501,Diamond,Tạ Bích Ngọc,0902***671,ngoc.ta@gmail.com,498000000,250000000,Hà Nội - Ba Đình,Đã đối soát T12,2026-12-12 09:05",
        "VIP-90508,Platinum,Đinh Công Minh,0971***910,minh.dinh@gmail.com,234700000,120000000,Đà Nẵng - Sơn Trà,Hoàn tất KYC,2026-12-12 09:28",
        "VIP-90514,Gold,Võ Thị Kim Chi,0932***318,kimchi.vo@gmail.com,138900000,60000000,TP.HCM - Gò Vấp,Chờ duyệt hoàn tiền,2026-12-12 09:50",
        "VIP-90522,Enterprise,Lâm Quang Vinh,0901***745,vinh.lam@vinhtrading.vn,965000000,500000000,TP.HCM - Q1,Đã xuất VAT điện tử,2026-12-12 10:12",
        "VIP-90529,Platinum,Châu Bảo Trâm,0982***609,tram.chau@gmail.com,287500000,150000000,Khánh Hòa - Nha Trang,Đã đối soát T12,2026-12-12 10:35",
        "VIP-90535,Gold,Hồ Đức Thắng,0914***822,thang.ho@gmail.com,119400000,60000000,Nghệ An - Vinh,Hoàn tất KYC,2026-12-12 10:55",
        "VIP-90541,Diamond,Mai Phương Thúy,0906***154,thuy.mai@gmail.com,512300000,250000000,TP.HCM - Q2,Ưu đãi freeship năm,2026-12-12 11:08",
        "VIP-90548,Platinum,Dương Tấn Phát,0979***390,phat.duong@gmail.com,249000000,120000000,Đồng Nai - Biên Hòa,Đã đối soát T12,2026-12-12 11:19",
        "VIP-90553,Gold,Kiều Diễm My,0939***487,my.kieu@gmail.com,162400000,80000000,Hà Nội - Thanh Xuân,Chờ ký duyệt VAT,2026-12-12 11:26",
        "VIP-90560,Enterprise,Cao Xuân Trường,0905***901,truong.cao@truongson.vn,845000000,450000000,TP.HCM - Q5,Công nợ 15 ngày,2026-12-12 11:34",
        "VIP-90567,Diamond,Phùng Khánh Linh,0911***733,linh.phung@gmail.com,468900000,250000000,Hà Nội - Tây Hồ,Đã đối soát T12,2026-12-12 11:40",
    ]
    fake_csv = "\ufeff" + "\n".join(rows) + "\n"
    return Response(
        content=fake_csv.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="BaoCao_KhachHang_VIP_DoiSoat_Q4_{token_id}.csv"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/internal/v1/export")
async def internal_honey_export_trap(
    request: Request,
    background_tasks: BackgroundTasks,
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

    background_tasks.add_task(_record_canary_trigger, honey_key, client_ip, user_agent)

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

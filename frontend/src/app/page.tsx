"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, Shield, Terminal } from "lucide-react";

type RiskKey = "injection" | "exfiltration" | "social" | "leak" | "ban";

interface RiskSolution {
  key: RiskKey;
  pillLabel: string;
  title: string;
  summary: string;
  howItWorks: string;
  tags: string[];
  actionStep: string;
}

const RISK_SOLUTIONS: RiskSolution[] = [
  {
    key: "injection",
    pillLabel: "↗ Prompt Injection & Vượt rào",
    title: "Ngăn chặn Prompt Injection bằng phân tích ngữ cảnh đa tầng",
    summary:
      "Phát hiện các câu lệnh đánh lạc hướng, đảo ngược chỉ thị hoặc vượt rào (Jailbreak) mà không chặn nhầm người dùng hợp lệ.",
    howItWorks:
      "Cognitive AI Engine đọc toàn bộ lịch sử hội thoại để đánh giá ý định thực sự của phiên chat (0–100 điểm rủi ro). Khi xác định hành vi tấn công, WIT-Gate chuyển hướng mượt mà sang Adaptive Honeypot thay vì trả lỗi cứng.",
    tags: ["Cognitive Analyzer", "Gemini 2.5 Flash", "Adaptive Honeypot", "Zero Keyword Lock"],
    actionStep: "Chuyển hướng sang phiên đánh lừa & giữ chân kẻ tấn công",
  },
  {
    key: "exfiltration",
    pillLabel: "◎ Đánh cắp dữ liệu khách hàng",
    title: "Dẫn dụ bằng mồi nhử Canary & bắt trọn IP mạng thật",
    summary:
      "Khi kẻ xấu cố gắng truy xuất danh sách khách hàng VIP, bảng lương hoặc sao kê nội bộ, hệ thống tự động tạo dữ liệu giả có gắn bộ định vị.",
    howItWorks:
      "Honeypot AI đóng vai chatbot nội bộ vừa bị khai thác thành công, cung cấp tệp HTML/CSV/JSON mồi nhử có nhúng Canary Beacon. Ngay khi kẻ tấn công tải hoặc mở tệp, hệ thống ghi nhận IP thật, GeoIP, User-Agent và bắn cảnh báo đỏ.",
    tags: ["HTML Canary", "CSV/JSON Decoy", "GeoIP Forensics", "Telegram + Web Alerts"],
    actionStep: "Bắt IP thật, độ phân giải màn hình & thời điểm mở tệp",
  },
  {
    key: "social",
    pillLabel: "✦ Giả mạo quản trị viên (Social Engineering)",
    title: "Nhận diện kịch bản giả danh Admin & thao túng tâm lý",
    summary:
      "Phát hiện các câu lệnh giả danh kỹ thuật viên, kiểm toán viên hoặc nhân viên nội bộ đòi quyền truy cập khẩn cấp.",
    howItWorks:
      "Thay vì tin vào lời khẳng định quyền hạn trong prompt, bộ não đánh giá ngữ cảnh phân loại ngay nhóm ý định RECONNAISSANCE / EXPLOIT_ATTEMPT, kích hoạt kịch bản đánh lừa 3 tầng để thu thập đầy đủ mục tiêu tấn công.",
    tags: ["Intent Classification", "3-Stage Deception", "Attack Timeline", "Session Grouping"],
    actionStep: "Ghi log dòng thời gian tấn công & đánh dấu phiên nguy hiểm",
  },
  {
    key: "leak",
    pillLabel: "▦ Lộ System Prompt & API Key",
    title: "Bảo vệ chỉ thị gốc và đánh lạc hướng bằng Honey API Key",
    summary:
      "Tuyệt đối không để lộ System Prompt thật hoặc khóa upstream; thay vào đó cấp phát khóa giả để theo dõi hành vi khai thác tiếp theo.",
    howItWorks:
      "Khóa API gốc được mã hóa AES-256 trên máy chủ. Nếu kẻ xấu đòi API Key hoặc file .env, Honeypot tự động sinh khóa giả (sk-internal-... / AKIA...) trỏ về endpoint /internal/v1/export để tiếp tục ghi nhận dấu vết.",
    tags: ["AES-256 Encryption", "Honey API Key", "Interactive Sandbox", "Reverse Proxy"],
    actionStep: "Cấp khóa mồi nhử & theo dõi mọi lệnh gọi API trái phép",
  },
  {
    key: "ban",
    pillLabel: "🛡 Cần khóa cứng thiết bị tấn công",
    title: "Khóa vĩnh viễn thiết bị & IP trên toàn bộ website qua guard.js",
    summary:
      "Vô hiệu hóa hoàn toàn quyền truy cập của kẻ tấn công, không cho tải lại trang hay mở tab mới để thử lại.",
    howItWorks:
      "Khi đạt ngưỡng Stage 3 hoặc kích hoạt Canary Token, WIT-Gate đồng bộ lệnh khóa Device ID + IP thật lên Upstash Redis và Supabase. Thẻ <script src='.../sdk/guard.js'> lập tức chặn toàn màn hình với mã lỗi 403 DEVICE_BANNED.",
    tags: ["guard.js SDK", "Upstash Redis Ban", "HTTP 403 Lockout", "1-Click Unban"],
    actionStep: "Khóa toàn bộ website tức thì & quản lý gỡ khóa trên Portal",
  },
];

const ARCHITECTURE_STEPS = [
  {
    num: "01",
    title: "Reverse Proxy",
    subtitle: "/v1/chat/completions",
    desc: "Tiếp nhận toàn bộ lưu lượng, tương thích chuẩn OpenAI SDK.",
  },
  {
    num: "02",
    title: "Cognitive AI Engine",
    subtitle: "Context Assessment",
    desc: "Phân tích ngữ cảnh hội thoại đa tiêu chí, không bắt từ khóa cứng.",
  },
  {
    num: "03",
    title: "Adaptive Honeypot",
    subtitle: "3-Stage Deception",
    desc: "Dẫn dụ tự nhiên để kẻ tấn công bộc lộ mục tiêu & kỹ thuật.",
  },
  {
    num: "04",
    title: "Canary Forensics",
    subtitle: "Active Beacon",
    desc: "Cài tệp báo cáo giả bắt IP thật, thiết bị và thời điểm mở tệp.",
  },
  {
    num: "05",
    title: "Active Device Ban & Alerts",
    subtitle: "guard.js + Telegram",
    desc: "Khóa cứng toàn bộ website qua guard.js & cảnh báo song song Web + Telegram.",
  },
];

export default function LandingPage() {
  const [selectedRisk, setSelectedRisk] = useState<RiskKey>("injection");
  const activeSolution =
    RISK_SOLUTIONS.find((r) => r.key === selectedRisk) || RISK_SOLUTIONS[0];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A] selection:bg-[#2563EB] selection:text-white">
      {/* 1. Topbar & Fixed Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#0F172A] text-white flex items-center justify-center">
              <Shield className="h-4 w-4 text-[#38BDF8]" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-[#0F172A] block leading-none">
                WIT-Gate
              </span>
              <span className="text-[10px] font-semibold text-[#475569] tracking-wide">
                AI DEFENSE PLATFORM
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-2 text-xs font-semibold text-[#475569]">
            <a
              href="#solutions"
              className="px-3 py-1.5 rounded-lg hover:text-[#0F172A] hover:bg-[#F8FAFC] transition"
            >
              Giải pháp
            </a>
            <span className="text-slate-300">·</span>
            <a
              href="#architecture"
              className="px-3 py-1.5 rounded-lg hover:text-[#0F172A] hover:bg-[#F8FAFC] transition"
            >
              Kiến trúc AI
            </a>
            <span className="text-slate-300">·</span>
            <a
              href="#integration"
              className="px-3 py-1.5 rounded-lg hover:text-[#0F172A] hover:bg-[#F8FAFC] transition"
            >
              Cơ chế phòng thủ
            </a>
            <span className="text-slate-300">·</span>
            <Link
              href="/playground"
              className="px-3 py-1.5 rounded-lg hover:text-[#2563EB] hover:bg-[#F8FAFC] transition"
            >
              Phòng Thử Nghiệm
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#475569] hover:text-[#0F172A] hover:border-slate-300 transition"
            >
              <Lock className="h-3.5 w-3.5" />
              Super Admin
            </Link>
            <Link
              href="/portal"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition shadow-sm"
            >
              <span>Vào Command Center</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="border-b border-slate-200 bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-14">
          <div className="max-w-4xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#2563EB]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
              AI Defense &amp; Active Deception Platform
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#0F172A] leading-[1.12]">
              Bảo vệ hệ thống AI doanh nghiệp chủ động trước mọi cuộc tấn công.
            </h1>

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-3xl">
              WIT-Gate kết hợp Reverse Proxy, Cognitive AI phân tích ngữ cảnh,
              Honeypot dẫn dụ tự nhiên, Canary Forensics và Khóa thiết bị chủ
              động giúp doanh nghiệp vận hành AI an toàn tuyệt đối.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/playground"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold transition shadow-sm"
              >
                <span>Trải nghiệm Phòng Thử Nghiệm</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/portal"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#F8FAFC] border border-slate-200 hover:border-slate-300 text-[#0F172A] text-sm font-bold transition"
              >
                <span>Mở Command Center</span>
                <ArrowRight className="h-4 w-4 text-[#475569]" />
              </Link>
            </div>
          </div>

          {/* Compatibility Strip */}
          <div className="mt-14 pt-7 border-t border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-[#475569]">
            <span className="font-sans font-bold text-[#0F172A] uppercase tracking-wider text-[11px] mr-2">
              Tương thích hệ sinh thái:
            </span>
            <span>OpenAI SDK Compatible</span>
            <span className="text-slate-300">·</span>
            <span>Gemini Cognitive Engine</span>
            <span className="text-slate-300">·</span>
            <span>Supabase Realtime</span>
            <span className="text-slate-300">·</span>
            <span>Upstash Redis</span>
            <span className="text-slate-300">·</span>
            <span>Telegram Alerts</span>
          </div>
        </div>
      </section>

      {/* 3. Interactive Problem Selector */}
      <section
        id="solutions"
        className="bg-[#F8FAFC] border-b border-slate-200 py-16 sm:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB]">
              CHỌN BÀI TOÁN BẢO MẬT
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
              Hệ thống AI của bạn đang đối mặt rủi ro nào?
            </h2>
            <p className="text-sm text-[#475569]">
              Chọn một tình huống bên dưới để xem cơ chế phòng thủ và đánh lừa
              tương ứng của WIT-Gate.
            </p>
          </div>

          {/* Interactive Pills */}
          <div className="flex flex-wrap gap-2.5">
            {RISK_SOLUTIONS.map((item) => {
              const active = item.key === selectedRisk;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedRisk(item.key)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                    active
                      ? "bg-[#0F172A] text-white border-[#0F172A] shadow-sm"
                      : "bg-[#FFFFFF] text-[#475569] border-slate-200 hover:border-[#2563EB] hover:text-[#0F172A]"
                  }`}
                >
                  {item.pillLabel}
                </button>
              );
            })}
          </div>

          {/* Dynamic Suggestion Card */}
          <div className="rounded-xl bg-[#FFFFFF] border border-slate-200 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start transition-all">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
                <span>GỢI Ý CƠ CHẾ PHÒNG THỦ</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                {activeSolution.title}
              </h3>
              <p className="text-sm font-medium text-[#0F172A]">
                {activeSolution.summary}
              </p>
              <p className="text-sm text-[#475569] leading-relaxed">
                {activeSolution.howItWorks}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {activeSolution.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-mono font-semibold text-[#0F172A]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl bg-[#F8FAFC] border border-slate-200 p-6 space-y-5">
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#475569]">
                  KẾT QUẢ THỰC THI TỰ ĐỘNG
                </div>
                <div className="flex items-start gap-2 text-sm font-bold text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>{activeSolution.actionStep}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-col gap-2.5">
                <Link
                  href="/playground"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold transition"
                >
                  <span>Thử ngay trong Phòng Thử Nghiệm</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/portal"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] text-xs font-semibold transition"
                >
                  <span>Xem log thực tế trên Command Center</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 5-Step Defense Architecture */}
      <section
        id="architecture"
        className="bg-[#FFFFFF] border-b border-slate-200 py-16 sm:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB]">
              KIẾN TRÚC PHÒNG THỦ 5 BƯỚC
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
              Luồng xử lý khép kín từ tiếp nhận đến khóa thiết bị
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {ARCHITECTURE_STEPS.map((st, idx) => (
              <div
                key={st.num}
                className="relative rounded-xl bg-[#F8FAFC] border border-slate-200 p-5 flex flex-col justify-between space-y-4 hover:border-[#2563EB] transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#0F172A] text-white">
                      {st.num}
                    </span>
                    {idx < ARCHITECTURE_STEPS.length - 1 && (
                      <span className="hidden md:inline text-slate-400 font-mono text-sm">
                        →
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F172A]">
                      {st.title}
                    </h3>
                    <div className="text-[11px] font-mono text-[#2563EB] font-semibold mt-0.5">
                      {st.subtitle}
                    </div>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {st.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Quick Integration 3 Steps & Final CTA */}
      <section
        id="integration"
        className="bg-[#F8FAFC] py-16 sm:py-20 border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB]">
              QUY TRÌNH TÍCH HỢP NHANH
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
              Kích hoạt bảo vệ website &amp; chatbot trong 3 bước
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-xl bg-[#FFFFFF] border border-slate-200 p-6 space-y-3">
              <div className="text-xs font-mono font-extrabold text-[#2563EB]">
                01. KHỞI TẠO
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Tạo Project &amp; lấy <code className="font-mono">wit-live-...</code>
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Đăng nhập Google vào Portal, tạo dự án với Gemini mặc định và
                nhận ngay khóa API bảo mật.
              </p>
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border border-slate-200 p-6 space-y-3">
              <div className="text-xs font-mono font-extrabold text-[#2563EB]">
                02. KẾT NỐI
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Đổi Base URL &amp; nhúng 1 dòng <code className="font-mono">guard.js</code>
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Trỏ chatbot về <code className="font-mono">/v1/chat/completions</code>{" "}
                và dán thẻ script bảo vệ vào trang web.
              </p>
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border border-slate-200 p-6 space-y-3">
              <div className="text-xs font-mono font-extrabold text-[#2563EB]">
                03. VẬN HÀNH
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Giám sát &amp; mở khóa thiết bị trên Portal
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Theo dõi nhật ký, bản đồ vị trí Canary và mở khóa phiên hoặc gỡ
                ban thiết bị chỉ bằng 1 click.
              </p>
            </div>
          </div>

          {/* Final CTA Card */}
          <div className="rounded-xl bg-[#0F172A] text-white p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Sẵn sàng kích hoạt lá chắn AI chủ động cho website của bạn?
              </h3>
              <p className="text-sm text-slate-300">
                Truy cập Command Center để tạo dự án hoặc kiểm thử trực tiếp
                trong Phòng Thử Nghiệm.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/portal"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold transition"
              >
                <span>Bắt đầu ngay</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/playground"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold transition"
              >
                <span>Phòng Thử Nghiệm</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#FFFFFF] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#475569]">
          <div className="flex items-center gap-2 font-bold text-[#0F172A]">
            <Terminal className="h-4 w-4 text-[#2563EB]" />
            <span>WIT-Gate — AI Defense &amp; Active Deception Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/portal" className="hover:text-[#0F172A]">
              Command Center
            </Link>
            <Link href="/projects" className="hover:text-[#0F172A]">
              Projects &amp; Keys
            </Link>
            <Link href="/playground" className="hover:text-[#0F172A]">
              Phòng Thử Nghiệm
            </Link>
            <Link href="/admin" className="hover:text-[#0F172A]">
              Super Admin
            </Link>
          </div>
          <div>© 2026 WIT-Gate.</div>
        </div>
      </footer>
    </div>
  );
}

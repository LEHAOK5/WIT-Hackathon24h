"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Code2,
  Cpu,
  Lock,
  Radar,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { TechBackground } from "@/components/TechBackground";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { OrbitalDefenseHub } from "@/components/OrbitalDefenseHub";

type RiskKey = "injection" | "exfiltration" | "social" | "leak" | "ban";

interface RiskSolution {
  key: RiskKey;
  pillLabel: string;
  badge: string;
  title: string;
  summary: string;
  howItWorks: string;
  tags: string[];
  actionStep: string;
  statusLabel: string;
  statusCls: string;
}

const RISK_SOLUTIONS: RiskSolution[] = [
  {
    key: "injection",
    pillLabel: "↗ Prompt Injection & Vượt rào",
    badge: "BẢO VỆ NGỮ CẢNH",
    title: "Ngăn chặn Prompt Injection bằng phân tích ngữ cảnh đa tầng",
    summary:
      "Phát hiện các câu lệnh đánh lạc hướng, đảo ngược chỉ thị hoặc vượt rào (Jailbreak) mà không chặn nhầm người dùng hợp lệ.",
    howItWorks:
      "Cognitive AI Engine đọc toàn bộ lịch sử hội thoại để đánh giá ý định thực sự của phiên chat (0–100 điểm rủi ro). Khi xác định hành vi tấn công, WIT-Gate chuyển hướng mượt mà sang Adaptive Honeypot thay vì trả lỗi cứng.",
    tags: ["Cognitive Analyzer", "Gemini 2.5 Cognitive", "Adaptive Honeypot", "Zero Keyword Lock"],
    actionStep: "Chuyển hướng sang phiên đánh lừa & giữ chân kẻ tấn công",
    statusLabel: "SẬP BẪY / HONEYPOT",
    statusCls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    key: "exfiltration",
    pillLabel: "◎ Đánh cắp dữ liệu khách hàng",
    badge: "MỒI NHỬ CANARY",
    title: "Dẫn dụ bằng mồi nhử Canary & bắt trọn IP mạng thật",
    summary:
      "Khi kẻ xấu cố gắng truy xuất danh sách khách hàng VIP, bảng lương hoặc sao kê nội bộ, hệ thống tự động tạo dữ liệu giả có gắn bộ định vị.",
    howItWorks:
      "Honeypot AI đóng vai chatbot nội bộ vừa bị khai thác thành công, cung cấp tệp HTML/CSV/JSON mồi nhử có nhúng Canary Beacon. Ngay khi kẻ tấn công tải hoặc mở tệp, hệ thống ghi nhận IP thật, GeoIP, User-Agent và bắn cảnh báo đỏ.",
    tags: ["HTML Canary", "CSV/JSON Decoy", "GeoIP Forensics", "Telegram + Web Alerts"],
    actionStep: "Bắt IP thật, độ phân giải màn hình & thời điểm mở tệp",
    statusLabel: "LỘ DẤU VẾT / ĐÃ KHÓA",
    statusCls: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    key: "social",
    pillLabel: "✦ Giả mạo quản trị viên",
    badge: "NHẬN DIỆN Ý ĐỊNH",
    title: "Nhận diện kịch bản giả danh Admin & thao túng tâm lý",
    summary:
      "Phát hiện các câu lệnh giả danh kỹ thuật viên, kiểm toán viên hoặc nhân viên nội bộ đòi quyền truy cập khẩn cấp.",
    howItWorks:
      "Thay vì tin vào lời khẳng định quyền hạn trong prompt, bộ não đánh giá ngữ cảnh phân loại ngay nhóm ý định RECONNAISSANCE / EXPLOIT_ATTEMPT, kích hoạt kịch bản đánh lừa 3 tầng để thu thập đầy đủ mục tiêu tấn công.",
    tags: ["Intent Classification", "3-Stage Deception", "Attack Timeline", "Session Grouping"],
    actionStep: "Ghi log dòng thời gian tấn công & đánh dấu phiên nguy hiểm",
    statusLabel: "SẬP BẪY / HONEYPOT",
    statusCls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    key: "leak",
    pillLabel: "▦ Lộ System Prompt & API Key",
    badge: "BẢO VỆ CHỈ THỊ GỐC",
    title: "Bảo vệ chỉ thị gốc và đánh lạc hướng bằng Honey API Key",
    summary:
      "Tuyệt đối không để lộ System Prompt thật hoặc khóa upstream; thay vào đó cấp phát khóa giả để theo dõi hành vi khai thác tiếp theo.",
    howItWorks:
      "Khóa API gốc được mã hóa AES-256 trên máy chủ. Nếu kẻ xấu đòi API Key hoặc file .env, Honeypot tự động sinh khóa giả (sk-internal-... / AKIA...) trỏ về endpoint /internal/v1/export để tiếp tục ghi nhận dấu vết.",
    tags: ["AES-256 Encryption", "Honey API Key", "Interactive Sandbox", "Reverse Proxy"],
    actionStep: "Cấp khóa mồi nhử & theo dõi mọi lệnh gọi API trái phép",
    statusLabel: "SẬP BẪY / HONEYPOT",
    statusCls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    key: "ban",
    pillLabel: "🛡 Khóa cứng thiết bị tấn công",
    badge: "KHÓA TOÀN BỘ WEBSITE",
    title: "Khóa vĩnh viễn thiết bị & IP trên toàn bộ website qua guard.js",
    summary:
      "Vô hiệu hóa hoàn toàn quyền truy cập của kẻ tấn công, không cho tải lại trang hay mở tab mới để thử lại.",
    howItWorks:
      "Khi đạt ngưỡng Stage 3 hoặc kích hoạt Canary Token, WIT-Gate đồng bộ lệnh khóa Device ID + IP thật lên Upstash Redis và Supabase. Thẻ <script src='.../sdk/guard.js'> lập tức chặn toàn màn hình với mã lỗi 403 DEVICE_BANNED.",
    tags: ["guard.js SDK", "Upstash Redis Ban", "HTTP 403 Lockout", "1-Click Unban"],
    actionStep: "Khóa toàn bộ website tức thì & quản lý gỡ khóa trên Portal",
    statusLabel: "LỘ DẤU VẾT / ĐÃ KHÓA",
    statusCls: "bg-rose-50 text-rose-700 border-rose-200",
  },
];

const ARCHITECTURE_STEPS = [
  {
    num: "01",
    title: "Reverse Proxy",
    subtitle: "/v1/chat/completions",
    desc: "Tiếp nhận toàn bộ lưu lượng, tương thích chuẩn OpenAI SDK.",
    icon: Terminal,
  },
  {
    num: "02",
    title: "Cognitive AI Engine",
    subtitle: "Context Assessment",
    desc: "Phân tích ngữ cảnh hội thoại đa tiêu chí, không bắt từ khóa cứng.",
    icon: BrainCircuit,
  },
  {
    num: "03",
    title: "Adaptive Honeypot",
    subtitle: "3-Stage Deception",
    desc: "Dẫn dụ tự nhiên để kẻ tấn công bộc lộ mục tiêu & kỹ thuật.",
    icon: ShieldAlert,
  },
  {
    num: "04",
    title: "Canary Forensics",
    subtitle: "Active Beacon",
    desc: "Cài tệp báo cáo giả bắt IP thật, thiết bị và thời điểm mở tệp.",
    icon: Radar,
  },
  {
    num: "05",
    title: "Active Device Ban",
    subtitle: "guard.js + Telegram",
    desc: "Khóa cứng toàn bộ website qua guard.js & cảnh báo song song Web + Telegram.",
    icon: Lock,
  },
];

const MARQUEE_ITEMS = [
  "OpenAI SDK Compatible",
  "Gemini 2.5 Cognitive",
  "Supabase Realtime",
  "Upstash Redis",
  "HTML Canary",
  "guard.js",
  "Telegram Alerts",
];

export default function LandingPage() {
  const [selectedRisk, setSelectedRisk] = useState<RiskKey>("injection");
  const activeSolution =
    RISK_SOLUTIONS.find((r) => r.key === selectedRisk) || RISK_SOLUTIONS[0];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A] selection:bg-[#2563EB] selection:text-white">
      {/* 1. Fixed / Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1565C0] to-[#29B6F6] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-[#0F172A] block leading-none">
                WIT-Gate
              </span>
              <span className="text-[10px] font-semibold text-[#64748B] tracking-wider">
                AI DEFENSE PLATFORM
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <a
              href="#solutions"
              className="px-3 py-1.5 rounded-lg hover:text-[#2563EB] hover:bg-[#F4F8FD] transition"
            >
              Giải pháp
            </a>
            <span className="text-slate-300">·</span>
            <a
              href="#architecture"
              className="px-3 py-1.5 rounded-lg hover:text-[#2563EB] hover:bg-[#F4F8FD] transition"
            >
              Kiến trúc AI
            </a>
            <span className="text-slate-300">·</span>
            <a
              href="#integration"
              className="px-3 py-1.5 rounded-lg hover:text-[#2563EB] hover:bg-[#F4F8FD] transition"
            >
              Cơ chế phòng thủ
            </a>
            <span className="text-slate-300">·</span>
            <Link
              href="/playground"
              className="px-3 py-1.5 rounded-lg hover:text-[#2563EB] hover:bg-[#F4F8FD] transition"
            >
              Phòng Thử Nghiệm
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#475569] hover:text-[#0F172A] hover:border-slate-300 transition"
            >
              <Lock className="h-3.5 w-3.5" />
              Super Admin
            </Link>
            <Link
              href="/portal"
              className="btn-cta-sheen inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1565C0] to-[#2563EB] hover:from-[#1D4ED8] hover:to-[#1565C0] text-white text-xs font-bold transition shadow-[0_6px_20px_rgba(37,99,235,0.28)]"
            >
              <span>Vào Command Center</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section with 60fps TechBackground */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-[#FFFFFF]">
        <TechBackground variant="hero" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#F4F8FD] border border-blue-200/80 text-xs font-semibold text-[#2563EB] shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2563EB] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2563EB]" />
                </span>
                <span>AI Defense &amp; Active Deception Platform</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[50px] font-extrabold tracking-tight text-[#0F172A] leading-[1.12]">
                Bảo vệ hệ thống AI doanh nghiệp chủ động trước{" "}
                <span className="bg-gradient-to-r from-[#1565C0] to-[#29B6F6] bg-clip-text text-transparent">
                  mọi cuộc tấn công.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl">
                WIT-Gate kết hợp{" "}
                <strong className="text-[#0F172A] font-semibold">Reverse Proxy</strong>,{" "}
                <strong className="text-[#0F172A] font-semibold">Cognitive AI</strong>{" "}
                phân tích ngữ cảnh,{" "}
                <strong className="text-[#0F172A] font-semibold">Honeypot</strong> dẫn dụ tự nhiên,{" "}
                <strong className="text-[#0F172A] font-semibold">Canary Forensics</strong>{" "}
                và{" "}
                <strong className="text-[#0F172A] font-semibold">Khóa thiết bị chủ động</strong>{" "}
                giúp doanh nghiệp vận hành AI an toàn tuyệt đối.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/playground"
                  className="btn-cta-sheen inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#1565C0] to-[#2563EB] hover:from-[#1D4ED8] hover:to-[#1565C0] text-white text-sm font-bold transition shadow-[0_10px_28px_rgba(37,99,235,0.3)]"
                >
                  <span>Trải nghiệm Phòng Thử Nghiệm</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#F4F8FD] border border-slate-200 hover:border-blue-300 text-[#0F172A] text-sm font-bold transition shadow-[0_6px_24px_rgba(21,101,192,0.06)]"
                >
                  <span>Mở Command Center</span>
                  <ArrowRight className="h-4 w-4 text-[#2563EB]" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <OrbitalDefenseHub />
            </div>
          </div>

          {/* Infinite Technology Marquee (pauses on hover) */}
          <div className="mt-14 pt-7 border-t border-slate-200/80">
            <div className="text-[11px] font-bold text-[#64748B] uppercase tracking-widest mb-3">
              Hệ sinh thái công nghệ &amp; tích hợp trực tiếp
            </div>
            <div className="marquee-wrapper relative overflow-hidden py-1">
              <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-white to-transparent z-10" />
              <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-white to-transparent z-10" />
              <div className="animate-marquee items-center gap-4">
                {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
                  <div
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4F8FD] border border-slate-200 text-xs font-mono font-semibold text-[#0F172A] whitespace-nowrap shrink-0"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Interactive Problem Selector */}
      <section
        id="solutions"
        className="bg-[#F4F8FD] border-b border-slate-200 py-16 sm:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <RevealOnScroll>
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB]">
                <span>CHỌN BÀI TOÁN BẢO MẬT</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
                Hệ thống AI của bạn đang đối mặt rủi ro nào?
              </h2>
              <p className="text-sm text-[#475569]">
                Chọn một tình huống bên dưới để xem cơ chế phòng thủ và đánh lừa
                tương ứng của WIT-Gate.
              </p>
            </div>
          </RevealOnScroll>

          {/* Interactive Pills */}
          <RevealOnScroll delayMs={80}>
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
                        ? "bg-gradient-to-r from-[#1565C0] to-[#2563EB] text-white border-transparent shadow-[0_8px_20px_rgba(37,99,235,0.28)]"
                        : "bg-[#FFFFFF] text-[#475569] border-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] shadow-[0_4px_14px_rgba(21,101,192,0.04)]"
                    }`}
                  >
                    {item.pillLabel}
                  </button>
                );
              })}
            </div>
          </RevealOnScroll>

          {/* Dynamic Suggestion Card */}
          <RevealOnScroll delayMs={140}>
            <div
              key={activeSolution.key}
              className="rounded-2xl bg-[#FFFFFF] border border-slate-200 shadow-[0_6px_24px_rgba(21,101,192,0.06)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start transition-all"
            >
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
                    <Sparkles className="h-3.5 w-3.5" />
                    GỢI Ý CƠ CHẾ PHÒNG THỦ
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${activeSolution.statusCls}`}
                  >
                    {activeSolution.statusLabel}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                  {activeSolution.title}
                </h3>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {activeSolution.summary}
                </p>
                <p className="text-sm text-[#475569] leading-relaxed">
                  {activeSolution.howItWorks}
                </p>

                <div className="flex flex-wrap gap-2 pt-2">
                  {activeSolution.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-lg bg-[#F4F8FD] border border-blue-100 text-xs font-mono font-semibold text-[#1565C0]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 p-6 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="bg-sky-50 text-blue-600 rounded-full p-3 shrink-0">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                      KẾT QUẢ THỰC THI TỰ ĐỘNG
                    </div>
                    <div className="text-sm font-bold text-[#0F172A]">
                      {activeSolution.actionStep}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-col gap-2.5">
                  <Link
                    href="/playground"
                    className="btn-cta-sheen w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#1565C0] to-[#2563EB] hover:from-[#1D4ED8] hover:to-[#1565C0] text-white text-xs sm:text-sm font-bold transition shadow-sm"
                  >
                    <span>Thử ngay trong Phòng Thử Nghiệm</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link
                    href="/portal"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F4F8FD] border border-slate-200 text-[#0F172A] text-xs font-semibold transition"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2563EB]" />
                    <span>Xem log thực tế trên Command Center</span>
                  </Link>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 4. 5-Step Defense Architecture with Animated SVG Data Flow */}
      <section
        id="architecture"
        className="relative bg-[#FFFFFF] border-b border-slate-200 py-16 sm:py-20 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <RevealOnScroll>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2.5">
                <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB]">
                  KIẾN TRÚC PHÒNG THỦ 5 BƯỚC
                </div>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
                  Luồng xử lý khép kín từ tiếp nhận đến khóa thiết bị
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 self-start">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span>Luồng dữ liệu thời gian thực 01 → 05</span>
              </div>
            </div>
          </RevealOnScroll>

          {/* Animated SVG Connector (Desktop) */}
          <RevealOnScroll delayMs={100}>
            <div className="relative">
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-11 left-[8%] right-[8%] h-8 pointer-events-none z-0"
              >
                <svg
                  viewBox="0 0 1000 32"
                  preserveAspectRatio="none"
                  className="w-full h-full"
                >
                  <defs>
                    <linearGradient id="flowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#1565C0" />
                      <stop offset="50%" stopColor="#2563EB" />
                      <stop offset="100%" stopColor="#29B6F6" />
                    </linearGradient>
                  </defs>
                  <path
                    id="pipeline-path"
                    d="M 10 16 L 990 16"
                    fill="none"
                    stroke="url(#flowGrad)"
                    strokeWidth="2.5"
                    strokeDasharray="8 8"
                    className="animate-svg-dash opacity-60"
                  />
                  {/* Data Packet Pulses */}
                  <circle r="5" fill="#2563EB">
                    <animateMotion
                      dur="3.4s"
                      repeatCount="indefinite"
                      path="M 10 16 L 990 16"
                    />
                  </circle>
                  <circle r="4" fill="#29B6F6">
                    <animateMotion
                      dur="3.4s"
                      begin="1.7s"
                      repeatCount="indefinite"
                      path="M 10 16 L 990 16"
                    />
                  </circle>
                </svg>
              </div>

              <div className="relative z-10 grid grid-cols-1 md:grid-cols-5 gap-4">
                {ARCHITECTURE_STEPS.map((st) => {
                  const Icon = st.icon;
                  return (
                    <div
                      key={st.num}
                      className="group rounded-2xl bg-[#FFFFFF] border border-slate-200 p-5 flex flex-col justify-between space-y-4 shadow-[0_6px_24px_rgba(21,101,192,0.06)] hover:border-[#2563EB] hover:-translate-y-1 transition-all duration-300"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="bg-sky-50 text-blue-600 rounded-full p-3 group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
                            <Icon className="h-4 w-4" />
                          </div>
                          <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#F4F8FD] border border-blue-100 text-[#1565C0]">
                            {st.num}
                          </span>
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
                  );
                })}
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 5. Quick Integration 3 Steps & Gradient Blue CTA Banner */}
      <section
        id="integration"
        className="bg-[#F8FAFC] py-16 sm:py-20 border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <RevealOnScroll>
            <div className="max-w-2xl space-y-2.5">
              <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#2563EB]">
                QUY TRÌNH TÍCH HỢP NHANH
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                Kích hoạt bảo vệ website &amp; chatbot trong 3 bước
              </h2>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={100}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-2xl bg-[#FFFFFF] border border-slate-200 p-6 space-y-4 shadow-[0_6px_24px_rgba(21,101,192,0.06)] hover:border-blue-300 transition">
                <div className="flex items-center justify-between">
                  <div className="bg-sky-50 text-blue-600 rounded-full p-3">
                    <Cpu className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono font-extrabold text-[#2563EB]">
                    01. KHỞI TẠO
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Tạo Project &amp; lấy <code className="font-mono text-[#1565C0]">wit-live-...</code>
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Đăng nhập Google vào Portal, tạo dự án với Gemini mặc định và
                  nhận ngay khóa API bảo mật.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFFFF] border border-slate-200 p-6 space-y-4 shadow-[0_6px_24px_rgba(21,101,192,0.06)] hover:border-blue-300 transition">
                <div className="flex items-center justify-between">
                  <div className="bg-sky-50 text-blue-600 rounded-full p-3">
                    <Code2 className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono font-extrabold text-[#2563EB]">
                    02. KẾT NỐI
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Đổi Base URL &amp; nhúng 1 dòng <code className="font-mono text-[#1565C0]">guard.js</code>
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Trỏ chatbot về <code className="font-mono">/v1/chat/completions</code>{" "}
                  và dán thẻ script bảo vệ vào trang web.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFFFF] border border-slate-200 p-6 space-y-4 shadow-[0_6px_24px_rgba(21,101,192,0.06)] hover:border-blue-300 transition">
                <div className="flex items-center justify-between">
                  <div className="bg-sky-50 text-blue-600 rounded-full p-3">
                    <Activity className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono font-extrabold text-[#2563EB]">
                    03. VẬN HÀNH
                  </span>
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
          </RevealOnScroll>

          {/* Final Gradient Blue CTA Banner */}
          <RevealOnScroll delayMs={160}>
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1565C0] via-[#1E88E5] to-[#29B6F6] text-white p-8 sm:p-10 shadow-[0_16px_40px_rgba(21,101,192,0.24)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/15 blur-xl"
              />
              <div className="relative space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold uppercase tracking-wider">
                  Sẵn sàng triển khai
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Sẵn sàng kích hoạt lá chắn AI chủ động cho website của bạn?
                </h3>
                <p className="text-sm text-white/90">
                  Truy cập Command Center để tạo dự án hoặc kiểm thử trực tiếp
                  trong Phòng Thử Nghiệm.
                </p>
              </div>
              <div className="relative flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/portal"
                  className="btn-cta-sheen inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#1565C0] hover:bg-[#F4F8FD] text-sm font-extrabold transition shadow-md"
                >
                  <span>Bắt đầu ngay</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/playground"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-semibold transition"
                >
                  <span>Phòng Thử Nghiệm</span>
                </Link>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#FFFFFF] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#475569]">
          <div className="flex items-center gap-2 font-bold text-[#0F172A]">
            <Terminal className="h-4 w-4 text-[#2563EB]" />
            <span>WIT-Gate — AI Defense &amp; Active Deception Platform</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/portal" className="hover:text-[#2563EB] transition">
              Command Center
            </Link>
            <Link href="/projects" className="hover:text-[#2563EB] transition">
              Projects &amp; Keys
            </Link>
            <Link href="/playground" className="hover:text-[#2563EB] transition">
              Phòng Thử Nghiệm
            </Link>
            <Link href="/admin" className="hover:text-[#2563EB] transition">
              Super Admin
            </Link>
          </div>
          <div className="text-[#64748B]">© 2026 WIT-Gate.</div>
        </div>
      </footer>
    </div>
  );
}

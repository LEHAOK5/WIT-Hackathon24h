"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Globe,
  Layers,
  Lock,
  MapPin,
  Radar,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { usePortal } from "@/components/PortalContext";
import { TechBackground } from "@/components/TechBackground";
import { DefenseFunnelDiagram } from "@/components/landing/DefenseFunnelDiagram";
import { OrbitalDefenseHub } from "@/components/OrbitalDefenseHub";
import { BrandWordmark } from "@/components/BrandWordmark";
import {
  getSupabaseBrowserClient,
  isSupabaseOAuthConfigured,
} from "@/lib/supabase";

const PROBLEM_CARDS = [
  {
    num: "01",
    title: "Lộ System Prompt & Dữ liệu nội bộ",
    desc: "Kẻ xấu dùng câu lệnh đánh lạc hướng để ép AI tiết lộ chỉ thị hệ thống, cấu hình hoặc thông tin khách hàng.",
  },
  {
    num: "02",
    title: "Tấn công Prompt Injection & Jailbreak",
    desc: "Các mẫu câu giả danh quản trị viên hoặc vượt rào liên tục xuất hiện với biến thể mới khó lường.",
  },
  {
    num: "03",
    title: "Bộ lọc từ khóa chặn nhầm người thật",
    desc: "Quy tắc cứng nhắc khiến khách hàng bình thường bị chặn oan chỉ vì nhắc tới từ nhạy cảm trong ngữ cảnh hợp lệ.",
  },
  {
    num: "04",
    title: "Không bắt được IP thật & Thiết bị hacker",
    desc: "Tường lửa thông thường chỉ trả lỗi 403 mà không thu thập được dấu vết mạng, vị trí hay thiết bị xâm nhập.",
  },
  {
    num: "05",
    title: "Hacker thử đi thử lại trên nhiều phiên",
    desc: "Không có cơ chế khóa thiết bị toàn trang khiến kẻ tấn công dễ dàng tải lại trang và thử kỹ thuật mới.",
  },
  {
    num: "06",
    title: "Thiếu quản trị tập trung đa dự án",
    desc: "Khó theo dõi đồng thời nhiều chatbot, khóa API, bản đồ truy vết và phân quyền người dùng trên cùng nền tảng.",
  },
];

const CORE_SOLUTIONS = [
  {
    code: "01",
    title: "AI Context Detector",
    subtitle: "Phân tích ngữ cảnh hội thoại",
    desc: "Sử dụng Gemini phân tích toàn bộ lịch sử trò chuyện, chấm điểm rủi ro 0–100 và giải thích rõ ý định của người dùng.",
    icon: Cpu,
    points: ["Độ trễ <15ms", "Không chặn nhầm người thật", "Phân loại 5 mức ý định"],
  },
  {
    code: "02",
    title: "Active Honeypot 3 Tầng",
    subtitle: "Đánh lừa & Thu thập bằng chứng",
    desc: "AI đóng thế nhập vai chatbot nội bộ bị rò rỉ, từ chối khéo ở tầng 1, tung mồi nhử ở tầng 2 và khóa ở tầng 3.",
    icon: Layers,
    points: ["5 loại mồi nhử đa dạng", "Phản hồi tự nhiên như thật", "Giữ chân hacker để truy vết"],
  },
  {
    code: "03",
    title: "Canary Forensics & Map",
    subtitle: "Truy vết IP & Bản đồ vị trí",
    desc: "Gắn beacon ngầm trong tệp giả và Honey API Key để bắt IP mạng thật, GeoIP, User-Agent và hiển thị lên bản đồ.",
    icon: Radar,
    points: ["Bắt IP ngay khi mở tệp", "Cảnh báo Web + Telegram", "Dòng thời gian từng phiên"],
  },
  {
    code: "04",
    title: "Guard.js & Device Ban",
    subtitle: "Khóa toàn bộ website khách hàng",
    desc: "Nhúng 1 dòng <script> vào website để tự động khóa toàn màn hình HTTP 403 đối với thiết bị và IP vi phạm.",
    icon: ShieldAlert,
    points: ["Cài đặt trong 10 giây", "Chặn đồng bộ Device + IP", "Gỡ khóa (Unban) chỉ 1 chạm"],
  },
];

const PROCESS_STEPS = [
  {
    step: "01. Discover",
    title: "Phân tích ngữ cảnh",
    desc: "Kiểm tra lịch sử hội thoại, thiết bị và IP của từng phiên trước khi chuyển tiếp tới AI thật.",
  },
  {
    step: "02. Deceive",
    title: "Kích hoạt Honeypot",
    desc: "Chuyển hướng mượt mà sang AI đóng thế khi phát hiện dấu hiệu thăm dò hoặc khai thác lỗ hổng.",
  },
  {
    step: "03. Trace",
    title: "Truy vết Canary",
    desc: "Thu thập IP thật, vị trí GeoIP, độ phân giải màn hình và thiết bị ngay khi kẻ xấu mở mồi nhử.",
  },
  {
    step: "04. Lockout",
    title: "Khóa cứng thiết bị",
    desc: "Đồng bộ danh sách chặn lên Redis và kích hoạt Guard.js khóa toàn bộ quyền truy cập website.",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, loadingAuth } = usePortal();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const oauthReady = isSupabaseOAuthConfigured();

  useEffect(() => {
    if (!loadingAuth && currentUser) {
      router.replace("/portal");
    }
  }, [loadingAuth, currentUser, router]);

  const handleGoogleLogin = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Chưa cấu hình NEXT_PUBLIC_SUPABASE_ANON_KEY để kích hoạt đăng nhập Google."
      );
      return;
    }
    setSigningIn(true);
    setError(null);
    try {
      const { error: authErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/login`,
        },
      });
      if (authErr) throw authErr;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đăng nhập Google thất bại."
      );
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0F172A] selection:bg-[#1d87d1] selection:text-white">
      {/* Top Clean Header (WebCongNghe style) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-[1290px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
          <Link href="/login" className="flex items-center gap-3 group">
            <img
              src="/wit-gate-logo.png"
              alt="WIT-Gate Logo"
              className="w-11 h-11 object-contain shrink-0 drop-shadow-sm group-hover:scale-105 transition-transform"
            />
            <BrandWordmark subtitle="AI DEFENSE" size="md" />
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-[13px] font-semibold text-[#334155]">
            <a href="#problems" className="hover:text-[#365DFF] transition">
              Vấn đề AI
            </a>
            <a href="#solutions" className="hover:text-[#365DFF] transition">
              Giải pháp
            </a>
            <a href="#process" className="hover:text-[#365DFF] transition">
              Quy trình 4 bước
            </a>
            <Link href="/admin" className="hover:text-[#365DFF] transition">
              Super Admin
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#0F172A] hover:border-[#365DFF] hover:text-[#365DFF] transition"
            >
              <Lock className="h-3.5 w-3.5 text-[#365DFF]" />
              Cổng Admin
            </Link>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || loadingAuth}
              className="btn-cta-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#365DFF] hover:bg-[#2A4AD6] text-white text-xs font-bold shadow-[0_6px_18px_rgba(54,93,255,0.28)] transition disabled:opacity-50"
            >
              <span>
                {signingIn ? "Đang kết nối..." : "Đăng nhập bằng Google"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION (Asymmetric Executive Split - WebCongNghe style) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F4F8FD] to-white border-b border-slate-200 py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <TechBackground variant="hero" />
        <div className="relative z-10 max-w-[1290px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EEF2FF] border border-[#365DFF]/20 text-[#365DFF] text-xs font-bold tracking-wide">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#365DFF] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#365DFF]" />
              </span>
              NỀN TẢNG BẢO MẬT AI CHO DOANH NGHIỆP
            </div>

            <h1 className="text-3xl sm:text-[38px] lg:text-[42px] font-extrabold tracking-normal text-[#0F172A] leading-[1.28]">
              Xây dựng hệ thống AI{" "}
              <span className="bg-gradient-to-r from-[#365DFF] to-[#29B6F6] bg-clip-text text-transparent">
                an{"\u00A0"}toàn
              </span>
              <br className="hidden sm:block" />{" "}
              <span className="bg-gradient-to-r from-[#365DFF] to-[#29B6F6] bg-clip-text text-transparent">
                trước mọi cuộc tấn công.
              </span>
            </h1>

            <p className="text-base text-[#475569] leading-[1.7] max-w-2xl">
              WIT-Gate kết hợp{" "}
              <strong className="text-[#0F172A]">
                AI Reverse Proxy, Honeypot 3 tầng, Canary Forensics
              </strong>{" "}
              và <strong className="text-[#0F172A]">Guard.js SDK</strong> trong
              một nền tảng thống nhất — giúp doanh nghiệp phát hiện Prompt
              Injection, truy vết IP thật và khóa thiết bị xâm nhập ngay lập
              tức.
            </p>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-600">
                {error}
              </div>
            )}

            {!oauthReady && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
                <strong>Lưu ý cấu hình:</strong> Thêm{" "}
                <code className="font-mono font-bold">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                và bật Google Auth trong Supabase để kích hoạt đăng nhập.
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={signingIn || loadingAuth}
                className="btn-cta-sheen h-12 inline-flex items-center justify-center gap-2.5 px-6 rounded-xl bg-[#365DFF] hover:bg-[#2A4AD6] text-white text-sm font-bold shadow-[0_8px_22px_rgba(54,93,255,0.28)] transition disabled:opacity-50"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#FFFFFF"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span className="whitespace-nowrap">
                  {signingIn
                    ? "Đang chuyển hướng..."
                    : "Đăng nhập Google để bắt đầu"}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>

              <Link
                href="/admin"
                className="h-12 inline-flex items-center justify-center gap-2 px-6 rounded-xl bg-white hover:bg-[#F8FAFC] border border-slate-200 hover:border-[#365DFF]/40 text-[#0F172A] text-sm font-bold shadow-sm transition whitespace-nowrap"
              >
                <Lock className="h-4 w-4 text-[#365DFF] shrink-0" />
                <span>Trang Super Admin</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200/80 pt-5 border-t border-slate-200/80 max-w-xl">
              <div className="pr-4">
                <div className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums">
                  &lt;15ms
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  Độ trễ lọc AI
                </div>
              </div>
              <div className="px-4">
                <div className="text-xl sm:text-2xl font-extrabold text-[#365DFF] tabular-nums">
                  3 Tầng
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  Đánh lừa chủ động
                </div>
              </div>
              <div className="pl-4">
                <div className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums">
                  100%
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  Khóa thiết bị 403
                </div>
              </div>
            </div>
          </div>

          {/* Right 3D Funnel Architecture Diagram */}
          <div className="lg:col-span-6">
            <DefenseFunnelDiagram />
          </div>
        </div>
      </section>

      {/* EXECUTIVE SUMMARY CALLOUT (Italic gray, balanced layout) */}
      <section className="bg-white border-b border-slate-100 py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto rounded-2xl bg-[#F8FAFC]/90 border border-slate-200/80 px-6 sm:px-10 py-7 sm:py-8 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
          <div className="border-l-[3px] border-[#365DFF]/40 pl-5 sm:pl-6 space-y-3.5 italic text-[#64748B] text-sm sm:text-[15px] leading-[1.85]">
            <p>
              Hiện nay, ngày càng nhiều doanh nghiệp tích hợp Chatbot AI vào quy
              trình chăm sóc khách hàng và vận hành nội bộ, nhưng các hệ thống
              rất dễ bị khai thác qua các kỹ thuật như Prompt Injection hay
              Jailbreak để đánh cắp dữ liệu nhạy cảm.
            </p>
            <p>
              Các giải pháp phòng thủ truyền thống chủ yếu chỉ dừng lại ở việc
              chặn thụ động hoặc từ chối trả lời, khiến kẻ tấn công dễ dàng thử
              lại nhiều kịch bản để vượt rào trong khi doanh nghiệp không thu thập
              được dấu vết hay danh tính kẻ gian.
            </p>
            <p>
              Do đó, doanh nghiệp đang rất cần một cổng phòng thủ chủ động dạng
              &ldquo;cắm là chạy&rdquo; như WIT-Gate — vừa lọc tấn công tốc độ
              cao, vừa đánh lừa và truy vết ngược kẻ xấu bằng bẫy mật (Honeypot
              &amp; Canary Token), đồng thời tự động khóa thiết bị vi phạm để bảo
              vệ hệ thống toàn diện.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 1: PROBLEMS GRID */}
      <section
        id="problems"
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-[1290px] mx-auto space-y-10"
      >
        <div className="max-w-3xl space-y-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF2FF] text-[#365DFF] text-[11px] font-mono font-bold uppercase tracking-widest">
            THÁCH THỨC BẢO MẬT AI
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold tracking-tight text-[#0F172A] leading-[1.2] text-balance">
            Hệ thống AI của bạn đang gặp{" "}
            <span className="bg-gradient-to-r from-[#365DFF] to-[#29B6F6] bg-clip-text text-transparent">
              vấn{"\u00A0"}đề{"\u00A0"}gì?
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-2xl">
            Khi tích hợp Chatbot AI vào website bán hàng hoặc nội bộ, doanh
            nghiệp thường đối mặt với 6{"\u00A0"}rủi{"\u00A0"}ro bảo mật phổ biến dưới đây.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PROBLEM_CARDS.map((item) => (
            <div
              key={item.num}
              className="rounded-2xl bg-[#F8FAFC] hover:bg-white border border-slate-200/80 hover:border-[#365DFF]/40 p-6 transition-all hover:shadow-lg hover:shadow-slate-200/50 space-y-3"
            >
              <span className="inline-block font-mono text-xs font-extrabold text-[#365DFF] bg-[#EEF2FF] px-2.5 py-1 rounded-md">
                {item.num}
              </span>
              <h3 className="text-base font-bold text-[#0F172A]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: COMPREHENSIVE SOLUTIONS + ORBITAL AI HUB */}
      <section
        id="solutions"
        className="bg-[#F8FAFC] border-y border-slate-200/70 py-16 sm:py-20 px-4 sm:px-6 lg:px-8 overflow-hidden"
      >
        <div className="max-w-[1290px] mx-auto space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF2FF] text-[#365DFF] text-[11px] font-mono font-bold uppercase tracking-widest">
              GIẢI PHÁP TOÀN DIỆN CHO HỆ THỐNG AI
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold tracking-normal text-[#0F172A] leading-[1.3]">
              4 trụ cột bảo vệ trong
              <br className="hidden sm:block" />{" "}
              <span className="bg-gradient-to-r from-[#365DFF] to-[#29B6F6] bg-clip-text text-transparent">
                một nền tảng thống{"\u00A0"}nhất
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-5">
              {CORE_SOLUTIONS.map((sol) => {
                const Icon = sol.icon;
                return (
                  <div
                    key={sol.code}
                    className="h-full rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_6px_24px_rgba(21,101,192,0.05)] hover:shadow-[0_12px_32px_rgba(54,93,255,0.1)] hover:border-[#365DFF]/40 transition-all flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#EEF2FF] text-[#365DFF] flex items-center justify-center shrink-0">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="text-[10px] font-mono font-bold text-[#365DFF] tracking-wider">
                              PILLAR {sol.code}
                            </div>
                            <h3 className="text-base font-extrabold text-[#0F172A] leading-snug">
                              {sol.title}
                            </h3>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-[#475569] leading-[1.65]">
                        {sol.desc}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {sol.points.map((pt) => (
                        <span
                          key={pt}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200/80 text-[11px] font-semibold text-[#334155]"
                        >
                          <CheckCircle2 className="h-3 w-3 text-[#365DFF] shrink-0" />
                          <span>{pt}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Orbital AI Hub (Image 5 style) + Centered CTA */}
            <div className="lg:col-span-5 flex flex-col items-center space-y-5">
              <OrbitalDefenseHub />
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="btn-cta-sheen inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#EEF2FF] hover:bg-[#365DFF] text-[#365DFF] hover:text-white border border-[#365DFF]/20 text-xs sm:text-sm font-bold transition shadow-sm"
              >
                <span>Đăng nhập để cấu hình ngay</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: 4-STEP SYSTEM */}
      <section
        id="process"
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-[1290px] mx-auto space-y-10"
      >
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF2FF] text-[#365DFF] text-[11px] font-mono font-bold uppercase tracking-widest">
            WIT-GATE DEFENSE SYSTEM
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold tracking-[-0.01em] text-[#0F172A] leading-[1.28]">
            Quy trình vận hành{" "}
            <span className="bg-gradient-to-r from-[#365DFF] to-[#29B6F6] bg-clip-text text-transparent">
              chuẩn hóa 4{"\u00A0"}bước
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] max-w-2xl mx-auto leading-[1.7]">
            Tự động hóa hoàn toàn từ khâu phát hiện ý định tấn công
            <br className="hidden sm:block" /> đến khi khóa cứng thiết bị trên toàn bộ website.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROCESS_STEPS.map((st) => (
            <div
              key={st.step}
              className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 hover:border-[#365DFF] hover:-translate-y-0.5 hover:shadow-md transition-all"
            >
              <div className="text-xs font-mono font-extrabold text-[#365DFF]">
                {st.step}
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">{st.title}</h3>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                {st.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: MODERN TECH CTA BANNER */}
      <section className="pb-16 px-4 sm:px-6 lg:px-8 max-w-[1290px] mx-auto">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1E3A8A] via-[#365DFF] to-[#29B6F6] text-white p-8 sm:p-12 shadow-[0_20px_48px_rgba(54,93,255,0.25)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Subtle tech grid overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/15 blur-2xl"
          />

          <div className="relative z-10 lg:col-span-8 space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-mono font-bold uppercase tracking-widest text-white">
              SẴN SÀNG TRIỂN KHAI NGAY
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold tracking-[-0.01em] leading-[1.26]">
              Nhận lá chắn bảo mật phù hợp
              <br className="hidden sm:block" /> cho hệ thống AI của{"\u00A0"}bạn.
            </h2>
            <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-[1.75]">
              Đăng nhập bằng Google để tạo dự án đầu tiên, nhận khóa{" "}
              <code className="font-mono font-bold bg-white/15 px-1.5 py-0.5 rounded text-white">
                wit-live-...
              </code>
              ,
              <br className="hidden sm:block" /> lấy thẻ{" "}
              <code className="font-mono font-bold bg-white/15 px-1.5 py-0.5 rounded text-white">
                guard.js
              </code>{" "}
              và giám sát trực tiếp trên bản đồ truy vết.
            </p>
          </div>

          <div className="relative z-10 lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || loadingAuth}
              className="btn-cta-sheen w-full h-12 px-6 rounded-xl bg-white hover:bg-[#EEF2FF] text-[#2A4AD6] text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              <span>Đăng nhập bằng Google</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/admin"
              className="w-full h-12 px-6 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-bold flex items-center justify-center gap-2 backdrop-blur-sm transition"
            >
              <Lock className="h-4 w-4" />
              <span>Truy cập Super Admin</span>
            </Link>
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer className="border-t border-slate-200 bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1290px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-2.5 font-bold text-[#0F172A]">
            <img
              src="/wit-gate-logo.png"
              alt="WIT-Gate Logo"
              className="w-6 h-6 object-contain shrink-0"
            />
            <span>WIT-Gate — Nền tảng Bảo vệ AI &amp; Active Honeypot</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#problems" className="hover:text-[#1d87d1]">
              Vấn đề AI
            </a>
            <a href="#solutions" className="hover:text-[#1d87d1]">
              Giải pháp
            </a>
            <a href="#process" className="hover:text-[#1d87d1]">
              Quy trình
            </a>
            <Link href="/admin" className="hover:text-[#1d87d1]">
              Super Admin
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#1d87d1]" /> Việt Nam
            </span>
            <span className="inline-flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-[#1d87d1]" /> Cloud Serverless
            </span>
            <span className="inline-flex items-center gap-1">
              <Terminal className="h-3.5 w-3.5 text-[#1d87d1]" /> v2.0
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

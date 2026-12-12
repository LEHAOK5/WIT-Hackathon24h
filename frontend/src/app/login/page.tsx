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
  Radar,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { usePortal } from "@/components/PortalContext";
import {
  getSupabaseBrowserClient,
  isSupabaseOAuthConfigured,
} from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, loadingAuth } = usePortal();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const oauthReady = isSupabaseOAuthConfigured();

  useEffect(() => {
    if (!loadingAuth && currentUser) {
      router.replace("/");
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
    <div className="min-h-screen bg-[#F5F9FF] text-[#0F172A] relative overflow-x-hidden selection:bg-[#2563EB] selection:text-white">
      {/* Diagonal Ice-Blue Glass Ambient Glows (matching reference layout) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="absolute -top-40 right-[-10%] w-[68vw] h-[75vh] bg-gradient-to-br from-[#DBEAFE]/80 via-[#EFF6FF]/60 to-transparent blur-3xl -rotate-12"
          aria-hidden="true"
        />
        <div
          className="absolute top-[42%] -left-[12%] w-[55vw] h-[55vh] bg-gradient-to-tr from-[#BFDBFE]/50 via-[#E0F2FE]/40 to-transparent blur-3xl rotate-12"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-[-15%] right-[10%] w-[50vw] h-[45vh] bg-gradient-to-tl from-[#93C5FD]/40 via-[#DBEAFE]/30 to-transparent blur-3xl"
          aria-hidden="true"
        />
      </div>

      {/* Top Glass Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/75 backdrop-blur-xl border-b border-blue-100/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/login" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#38BDF8] text-white flex items-center justify-center shadow-[0_8px_20px_-4px_rgba(37,99,235,0.45)]">
              <Shield className="h-4 w-4" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-[#0F172A]">
              WIT-Gate
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-[#475569]">
            <a href="#approach" className="hover:text-[#2563EB] transition">
              Cơ chế bảo vệ
            </a>
            <a href="#architecture" className="hover:text-[#2563EB] transition">
              Kiến trúc 3 tầng
            </a>
            <a href="#integration" className="hover:text-[#2563EB] transition">
              Tích hợp SDK
            </a>
            <Link href="/admin" className="hover:text-[#2563EB] transition">
              Super Admin
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-[#334155] hover:text-[#2563EB] hover:bg-blue-50/70 transition"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin
            </Link>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || loadingAuth}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-[0_10px_24px_-6px_rgba(37,99,235,0.55)] transition disabled:opacity-50"
            >
              <span>{signingIn ? "Đang kết nối..." : "Đăng nhập ngay"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-8 sm:pt-14 pb-16 space-y-16 sm:space-y-24">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Left Hero Copy + Google Login CTA */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 backdrop-blur border border-blue-100 text-[11px] font-bold uppercase tracking-wider text-[#2563EB] shadow-sm">
              <Sparkles className="h-3 w-3" />
              Lá chắn AI Reverse Proxy &amp; Active Honeypot
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-[#0F172A]">
                Lá chắn thông minh{" "}
                <span className="bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#0EA5E9] bg-clip-text text-transparent">
                  cho mọi AI
                </span>
              </h1>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-md">
                WIT-Gate bảo vệ hệ thống Chatbot và LLM doanh nghiệp khỏi Prompt
                Injection, tự động dẫn dụ kẻ tấn công vào bẫy Honeypot và truy
                vết IP thật bằng mồi nhử Canary.
              </p>
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-600">
                {error}
              </div>
            )}

            {!oauthReady && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 leading-relaxed">
                <strong>Lưu ý cấu hình:</strong> Hãy thêm{" "}
                <code className="font-mono font-bold">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                và bật Google Auth trong Supabase để kích hoạt đăng nhập.
              </div>
            )}

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={signingIn || loadingAuth}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-[0_14px_30px_-8px_rgba(37,99,235,0.6)] transition hover:-translate-y-0.5 disabled:opacity-50"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#FFFFFF"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>
                  {signingIn
                    ? "Đang chuyển hướng tới Google..."
                    : "Đăng nhập bằng Google"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/85 backdrop-blur border border-blue-100 hover:border-blue-300 text-[#0F172A] text-sm font-semibold shadow-[0_8px_20px_-8px_rgba(15,23,42,0.1)] transition hover:-translate-y-0.5"
              >
                <Lock className="h-4 w-4 text-[#2563EB]" />
                <span>Trang Super Admin</span>
              </Link>
            </div>

            {/* Trust Micro Strip */}
            <div className="flex items-center gap-3 pt-2">
              <div className="flex -space-x-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#1D4ED8] to-[#38BDF8] border-2 border-white flex items-center justify-center text-[10px] font-bold text-white">
                  AI
                </div>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#2DD4BF] border-2 border-white flex items-center justify-center text-[10px] font-bold text-white">
                  HP
                </div>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#4F46E5] to-[#60A5FA] border-2 border-white flex items-center justify-center text-[10px] font-bold text-white">
                  CN
                </div>
              </div>
              <p className="text-xs text-[#64748B] font-medium">
                Đăng nhập Google để quản lý{" "}
                <span className="text-[#0F172A] font-semibold">
                  Dự án, Khóa API &amp; Bản đồ Truy vết
                </span>{" "}
                riêng biệt.
              </p>
            </div>
          </div>

          {/* Center Architectural Frosted-Glass Layers Visual */}
          <div className="lg:col-span-5 relative flex items-center justify-center min-h-[340px] sm:min-h-[400px]">
            <div className="relative w-full max-w-[380px] h-[340px]">
              {/* Annotation Arrow */}
              <div className="hidden sm:flex items-center gap-1.5 absolute -left-8 top-10 text-[11px] font-medium italic text-[#475569] z-30">
                <span>Prompt → Bẫy → Truy vết</span>
                <ArrowRight className="h-3 w-3 text-[#2563EB]" />
              </div>

              {/* Back Glass Slab */}
              <div className="absolute right-2 top-2 w-52 h-64 rounded-[28px] bg-gradient-to-br from-[#DBEAFE]/70 to-[#EFF6FF]/40 backdrop-blur-md border border-white/80 shadow-[0_20px_50px_-12px_rgba(37,99,235,0.2)] rotate-12" />

              {/* Middle Glowing Blue Glass Slab */}
              <div className="absolute left-10 top-8 w-52 h-64 rounded-[28px] bg-gradient-to-br from-[#3B82F6]/85 via-[#2563EB]/80 to-[#60A5FA]/75 backdrop-blur-xl border border-white/60 shadow-[0_25px_60px_-10px_rgba(37,99,235,0.45)] -rotate-6 flex flex-col justify-between p-5 text-white z-10">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                    <ShieldCheck className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
                    ACTIVE
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11px] text-blue-100 font-medium">
                    Ngữ cảnh AI Detector
                  </div>
                  <div className="text-lg font-extrabold leading-tight">
                    Đánh lừa 3 Tầng
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                    <div className="h-full w-4/5 rounded-full bg-white" />
                  </div>
                </div>
              </div>

              {/* Front Frosted White Glass Card */}
              <div className="absolute right-4 bottom-2 w-56 rounded-[24px] bg-white/85 backdrop-blur-2xl border border-white shadow-[0_24px_48px_-12px_rgba(15,23,42,0.14)] p-4 space-y-3 z-20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold text-[#0F172A]">
                      Canary Forensics
                    </span>
                  </div>
                  <Radar className="h-4 w-4 text-[#2563EB]" />
                </div>
                <div className="rounded-xl bg-[#F8FAFF] border border-blue-100/80 p-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B]">
                    <span>IP THẬT</span>
                    <span className="text-rose-600 font-bold">ĐÃ KHÓA</span>
                  </div>
                  <div className="text-xs font-mono font-bold text-[#0F172A]">
                    113.161.xx.xx • TP.HCM
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#2563EB]">
                  <span>Guard.js SDK</span>
                  <span>HTTP 403 Ban</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Vertical KPI Column (matching reference 50K+ / 3.2M / 99.9% / 150+) */}
          <div className="lg:col-span-2 flex lg:flex-col justify-between gap-4 sm:gap-5 border-t lg:border-t-0 lg:border-l border-blue-100/90 pt-6 lg:pt-0 lg:pl-6">
            <div className="space-y-0.5 pb-3 lg:border-b lg:border-blue-100/80">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] tabular-nums">
                &lt;15ms
              </div>
              <div className="text-[11px] font-medium text-[#64748B]">
                Độ trễ kiểm tra
              </div>
            </div>

            <div className="space-y-0.5 pb-3 lg:border-b lg:border-blue-100/80">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] tabular-nums">
                3 Tầng
              </div>
              <div className="text-[11px] font-medium text-[#64748B]">
                Bẫy Honeypot AI
              </div>
            </div>

            <div className="space-y-0.5 pb-3 lg:border-b lg:border-blue-100/80">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] tabular-nums">
                99.9%
              </div>
              <div className="text-[11px] font-medium text-[#64748B]">
                Uptime Cloud
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2.5 pt-1 text-[#64748B]">
              <Globe className="h-5 w-5 text-[#2563EB] shrink-0" />
              <span className="text-[11px] leading-tight font-medium">
                Bảo vệ AI toàn diện theo thời gian thực
              </span>
            </div>
          </div>
        </section>

        {/* SECTION / 01 — APPROACH & 3 FEATURE CARDS */}
        <section
          id="approach"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Left Angled Frosted Blue Panel */}
          <div className="lg:col-span-4 rounded-[28px] bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-[#BFDBFE]/70 border border-white/90 p-7 sm:p-8 shadow-[0_20px_50px_-15px_rgba(37,99,235,0.2)] flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-white/40 blur-xl" />
            <div className="space-y-3 relative">
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
                / 01 &nbsp; CÁCH TIẾP CẬN
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] leading-tight">
                Phòng thủ chủ động, không chỉ chặn cứng
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                Thay vì trả lỗi khô khan khiến hacker đổi chiêu, WIT-Gate đánh
                giá ngữ cảnh bằng Gemini AI, dẫn dụ kẻ tấn công để thu thập đủ
                IP thật, thiết bị và khóa vĩnh viễn.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-[#1D4ED8] hover:text-[#0F172A] transition relative w-fit"
            >
              <span>Khám phá ngay trong Portal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Right 3 Glassmorphic Feature Cards */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-[24px] bg-white/80 backdrop-blur-xl border border-blue-100/80 p-6 shadow-[0_12px_36px_-10px_rgba(37,99,235,0.12)] flex flex-col justify-between hover:-translate-y-1 transition-all">
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center">
                  <Cpu className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Bộ lọc Ngữ cảnh AI
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Phân tích toàn bộ lịch sử hội thoại để phân biệt chính xác
                    người dùng thật với kỹ thuật Prompt Injection hay giả danh.
                  </p>
                </div>
              </div>
              <div className="pt-5 text-xs font-semibold text-[#2563EB] flex items-center gap-1.5">
                <span>Độ chính xác cao</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="rounded-[24px] bg-white/80 backdrop-blur-xl border border-blue-100/80 p-6 shadow-[0_12px_36px_-10px_rgba(37,99,235,0.12)] flex flex-col justify-between hover:-translate-y-1 transition-all">
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 text-[#0284C7] flex items-center justify-center">
                  <Layers className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Honeypot Đa tầng
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Tự động nhập vai chatbot nội bộ bị rò rỉ, trả lời tự nhiên
                    và khéo léo cài mồi nhử HTML, CSV, JSON hoặc Honey API Key.
                  </p>
                </div>
              </div>
              <div className="pt-5 text-xs font-semibold text-[#2563EB] flex items-center gap-1.5">
                <span>Đánh lừa linh hoạt</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="rounded-[24px] bg-white/80 backdrop-blur-xl border border-blue-100/80 p-6 shadow-[0_12px_36px_-10px_rgba(37,99,235,0.12)] flex flex-col justify-between hover:-translate-y-1 transition-all">
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-[#4F46E5] flex items-center justify-center">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Canary &amp; Device Ban
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Bắt IP mạng thật, tọa độ GeoIP, thiết bị ngay khi mở mồi nhử
                    và khóa toàn bộ website qua Guard.js SDK.
                  </p>
                </div>
              </div>
              <div className="pt-5 text-xs font-semibold text-[#2563EB] flex items-center gap-1.5">
                <span>Chặn toàn trang web</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>
        </section>

        {/* TRUSTED TECH STACK STRIP */}
        <section className="rounded-2xl bg-white/70 backdrop-blur-md border border-blue-100/70 px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#64748B]">
            TƯƠNG THÍCH &amp; TÍCH HỢP MỌI HỆ THỐNG
          </span>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9 text-xs font-bold text-[#334155]">
            <span className="flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5 text-[#2563EB]" /> OpenAI SDK
            </span>
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" /> Google Gemini
            </span>
            <span className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[#2563EB]" /> Guard.js SDK
            </span>
            <span className="flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-[#2563EB]" /> Upstash Redis
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#2563EB]" /> Telegram
              Alerts
            </span>
          </div>
        </section>

        {/* SECTION / 02 — WORKSPACE IN YOUR HANDS */}
        <section
          id="architecture"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-5 space-y-5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
              / 02 &nbsp; TRUNG TÂM ĐIỀU HÀNH
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
              Toàn bộ phòng thủ{" "}
              <span className="text-[#2563EB]">trong tầm tay bạn</span>
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Theo dõi lưu lượng thời gian thực, xem dòng thời gian tấn công chi
              tiết, định vị kẻ xâm nhập trên bản đồ quét vị trí và gỡ khóa thiết
              bị chỉ với 1 lần chạm.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold shadow-md">
                <ShieldCheck className="h-4 w-4 text-[#38BDF8]" />
                <span>Google OAuth Bảo Mật</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-blue-100 text-[#0F172A] text-xs font-semibold shadow-sm">
                <Radar className="h-4 w-4 text-[#2563EB]" />
                <span>Bản đồ Truy vết IP</span>
              </div>
            </div>
          </div>

          {/* Right Frosted Glass Live Telemetry Mockup */}
          <div className="lg:col-span-7 relative">
            <div className="rounded-[28px] bg-gradient-to-br from-[#EFF6FF] via-white to-[#DBEAFE]/60 border border-white p-6 sm:p-8 shadow-[0_24px_60px_-15px_rgba(37,99,235,0.2)] relative overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/90 backdrop-blur border border-blue-100 p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0F172A]">
                      Trạng thái Giám sát
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      LIVE
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#64748B]">Yêu cầu an toàn</span>
                      <span className="font-mono font-bold text-emerald-600">
                        94.2%
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#64748B]">Phiên sập bẫy</span>
                      <span className="font-mono font-bold text-amber-600">
                        Honeypot Active
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#64748B]">Canary &amp; Ban</span>
                      <span className="font-mono font-bold text-rose-600">
                        Auto-Blocked
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] p-4 text-white shadow-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-blue-200">
                      Guard.js Integration
                    </span>
                    <Terminal className="h-4 w-4 text-sky-300" />
                  </div>
                  <pre className="text-[11px] font-mono text-blue-50 bg-black/25 rounded-xl p-3 overflow-x-auto leading-relaxed">
                    {`<script src="https://wit-gate-backend\n.vercel.app/sdk/guard.js\n?key=wit-live-..." />`}
                  </pre>
                  <div className="text-[11px] text-blue-100">
                    1 dòng mã để khóa toàn bộ trang web khi phát hiện tấn công.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION / 03 — READY TO START CTA & FOOTER */}
        <section
          id="integration"
          className="rounded-[32px] bg-gradient-to-br from-white via-[#EFF6FF] to-[#DBEAFE]/80 border border-white p-8 sm:p-12 shadow-[0_24px_60px_-15px_rgba(37,99,235,0.18)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-7 space-y-4">
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563EB]">
              / 03 &nbsp; SẴN SÀNG BẮT ĐẦU?
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
              Bảo vệ hệ thống AI{" "}
              <span className="text-[#2563EB]">ngay hôm nay</span>
            </h2>
            <p className="text-sm text-[#475569] max-w-lg leading-relaxed">
              Đăng nhập bằng Google để tạo dự án đầu tiên, nhận khóa{" "}
              <code className="font-mono font-semibold text-[#2563EB]">
                wit-live-...
              </code>{" "}
              và thử nghiệm mô phỏng tấn công trực tiếp trong Phòng Thử Nghiệm.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={signingIn || loadingAuth}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-[0_12px_28px_-6px_rgba(37,99,235,0.55)] transition disabled:opacity-50"
              >
                <span>Đăng nhập Google ngay</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-blue-50 border border-blue-100 text-[#0F172A] text-sm font-semibold transition"
              >
                <Lock className="h-4 w-4 text-[#2563EB]" />
                <span>Cổng Super Admin</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/85 backdrop-blur-xl border border-blue-100 p-6 shadow-md space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#38BDF8] text-white flex items-center justify-center shadow">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-[#0F172A]">
                    WIT-Gate Security Cloud
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    AI Proxy • Active Honeypot • Canary Forensics
                  </div>
                </div>
              </div>
              <p className="text-xs text-[#475569] italic leading-relaxed">
                &ldquo;Biến mỗi lượt tấn công Prompt Injection thành dữ liệu
                truy vết thực tế và tự động vô hiệu hóa thiết bị xâm nhập.&rdquo;
              </p>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-[#64748B]">
                <span>© 2026 WIT-Gate Platform</span>
                <span className="font-mono text-[#2563EB] font-semibold">
                  v2.0 Production
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

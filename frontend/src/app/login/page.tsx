"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  Globe,
  Layers,
  Lock,
  MapPin,
  Radar,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { usePortal } from "@/components/PortalContext";
import {
  getSupabaseBrowserClient,
  isSupabaseOAuthConfigured,
} from "@/lib/supabase";

type FeatureTabKey = "detector" | "honeypot" | "canary" | "guard";

const FEATURE_TABS: {
  key: FeatureTabKey;
  label: string;
  badge: string;
  title: string;
  desc: string;
  bullets: string[];
  metricLabel: string;
  metricValue: string;
}[] = [
  {
    key: "detector",
    label: "1. Bộ lọc AI Ngữ cảnh",
    badge: "AI Context Engine",
    title: "Phân tích ngữ cảnh hội thoại chính xác bằng Gemini",
    desc: "Không chặn cứng theo từ khóa máy móc. WIT-Gate đọc toàn bộ lịch sử trò chuyện để phân biệt người dùng thật với kẻ tấn công đang dò lỗ hổng hay giả danh quản trị viên.",
    bullets: [
      "Độ trễ kiểm tra siêu nhanh dưới 15ms ở tầng tiền xử lý",
      "Chấm điểm rủi ro 0–100 kèm giải thích lý do bằng tiếng Việt",
      "Tự động phân loại: Bình thường, Thăm dò, Khai thác, Đánh cắp dữ liệu",
    ],
    metricLabel: "Độ chính xác ngữ cảnh",
    metricValue: "99.4%",
  },
  {
    key: "honeypot",
    label: "2. Honeypot Đa tầng",
    badge: "3-Stage Deception",
    title: "Dẫn dụ kẻ tấn công qua 3 tầng đánh lừa tự nhiên",
    desc: "Thay vì báo lỗi khô khan khiến hacker đổi kỹ thuật, AI đóng thế nhập vai chatbot nội bộ bị rò rỉ, từng bước dẫn dụ để thu thập đầy đủ bằng chứng trước khi khóa.",
    bullets: [
      "Tầng 1: Từ chối khéo léo và hé lộ lỗ hổng giả thuyết phục",
      "Tầng 2: Tung mồi nhử HTML, CSV, JSON hoặc Honey API Key",
      "Tầng 3: Thu đủ dấu vết và tự động kích hoạt khóa thiết bị",
    ],
    metricLabel: "Tỷ lệ giữ chân hacker",
    metricValue: "3.4x",
  },
  {
    key: "canary",
    label: "3. Mồi nhử Canary",
    badge: "Active Forensics",
    title: "Bắt IP thật, Thiết bị & Vị trí ngay khi mở tệp",
    desc: "Mỗi tệp báo cáo giả hoặc API Key mồi nhử đều gắn bộ định vị ngầm. Ngay khi kẻ tấn công tải hoặc mở tệp, hệ thống lập tức ghi nhận IP mạng thật và bắn cảnh báo đỏ.",
    bullets: [
      "Bắt chính xác IP thật (x-forwarded-for), GeoIP, User-Agent, màn hình",
      "Cảnh báo song song tức thì trên Web Portal và Telegram Bot",
      "Lưu dòng thời gian tấn công và ghim tọa độ lên Bản đồ Quét Vị trí",
    ],
    metricLabel: "Thời gian truy vết",
    metricValue: "Tức thì",
  },
  {
    key: "guard",
    label: "4. Khóa Thiết bị Guard.js",
    badge: "Website Protection SDK",
    title: "Khóa toàn bộ website khách hàng chỉ với 1 dòng mã",
    desc: "Khi thiết bị hoặc IP bị đánh dấu tấn công, Guard.js SDK tự động chặn truy cập toàn bộ trang web của bạn bằng màn hình 403, ngăn chặn mọi thao tác tiếp theo.",
    bullets: [
      "Nhúng 1 thẻ <script> duy nhất vào bất kỳ website nào",
      "Kiểm tra đồng thời cả Device ID và IP thật trên Redis toàn cục",
      "Gỡ khóa (Unban) từng thiết bị hoặc tất cả chỉ bằng 1 click",
    ],
    metricLabel: "Tốc độ chặn Edge",
    metricValue: "<10ms",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, loadingAuth } = usePortal();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FeatureTabKey>("detector");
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

  const currentFeature =
    FEATURE_TABS.find((t) => t.key === activeTab) || FEATURE_TABS[0];

  return (
    <div className="min-h-screen bg-white text-[#0F172A] selection:bg-[#2563EB] selection:text-white">
      {/* Top Announcement Strip (LadiPage style) */}
      <div className="bg-gradient-to-r from-[#1E40AF] via-[#2563EB] to-[#0284C7] text-white text-[11px] sm:text-xs font-medium py-2 px-4 text-center">
        <span className="inline-flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-sky-200 shrink-0" />
          <span>
            <strong>WIT-Gate V2.0:</strong> Bảo vệ Chatbot AI &amp; Khóa thiết bị
            tấn công toàn trang chỉ với 1 dòng mã Guard.js
          </span>
        </span>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/login" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white flex items-center justify-center shadow-md shadow-blue-500/25">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#0F172A] block leading-none">
                WIT-Gate
              </span>
              <span className="text-[10px] font-semibold text-[#2563EB] tracking-wide">
                AI DEFENSE PLATFORM
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-[#475569]">
            <a href="#features" className="hover:text-[#2563EB] transition">
              Tính năng
            </a>
            <a href="#solutions" className="hover:text-[#2563EB] transition">
              Cơ chế 3 tầng
            </a>
            <a href="#steps" className="hover:text-[#2563EB] transition">
              Triển khai 3 bước
            </a>
            <Link href="/admin" className="hover:text-[#2563EB] transition">
              Super Admin
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#334155] hover:bg-slate-100 transition"
            >
              <Lock className="h-3.5 w-3.5 text-[#2563EB]" />
              Quản trị
            </Link>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || loadingAuth}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-blue-600/25 transition disabled:opacity-50"
            >
              <span>{signingIn ? "Đang kết nối..." : "Bắt đầu miễn phí"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* CENTERED HERO SECTION (Signature LadiPage Layout) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F0F6FF] via-[#F8FBFF] to-white pt-12 sm:pt-16 pb-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-blue-100 text-xs font-semibold text-[#2563EB] shadow-sm">
            <ShieldCheck className="h-4 w-4" />
            Nền tảng Bảo vệ AI &amp; Active Honeypot Toàn diện
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#0F172A] leading-[1.12]">
            Lá chắn thông minh cho Chatbot AI{" "}
            <span className="text-[#2563EB]">
              bắt trọn dấu vết &amp; khóa hacker tức thì
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#475569] max-w-2xl mx-auto leading-relaxed">
            Ngăn chặn Prompt Injection theo ngữ cảnh, tự động dẫn dụ kẻ tấn công
            vào bẫy Honeypot 3 tầng, truy vết IP thật qua mồi nhử Canary và bảo
            vệ toàn bộ website chỉ với 1 dòng mã.
          </p>

          {error && (
            <div className="max-w-lg mx-auto rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-600">
              {error}
            </div>
          )}

          {!oauthReady && (
            <div className="max-w-lg mx-auto rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
              <strong>Lưu ý cấu hình:</strong> Thêm{" "}
              <code className="font-mono font-bold">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              và bật Google Auth trong Supabase để đăng nhập.
            </div>
          )}

          {/* Centered CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || loadingAuth}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 disabled:opacity-50"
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
                  : "Đăng nhập bằng Google miễn phí"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] text-sm font-bold shadow-sm transition"
            >
              <Lock className="h-4 w-4 text-[#2563EB]" />
              <span>Trang Super Admin</span>
            </Link>
          </div>

          <p className="text-xs text-[#64748B]">
            Tặng ngay không gian quản lý dự án riêng • Tích hợp Gemini mặc định
            • Không cần cấu hình phức tạp
          </p>

          {/* Centered Product Preview Mockup (LadiPage signature browser frame) */}
          <div className="pt-6">
            <div className="rounded-2xl bg-white border border-blue-100 shadow-[0_25px_70px_-15px_rgba(37,99,235,0.22)] overflow-hidden text-left">
              {/* Browser Top Chrome */}
              <div className="bg-slate-50 border-b border-slate-100 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>
                <div className="px-3 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-mono text-[#64748B]">
                  https://wit-gate-portal.vercel.app
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  LIVE PROTECTION
                </span>
              </div>

              {/* Mockup Dashboard Body */}
              <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-5 bg-gradient-to-br from-white to-[#F8FAFF]">
                <div className="md:col-span-4 space-y-3">
                  <div className="rounded-xl bg-[#2563EB] text-white p-4 shadow-md space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-blue-100">
                      <span>Trạng thái Hệ thống</span>
                      <Activity className="h-4 w-4" />
                    </div>
                    <div className="text-2xl font-extrabold">Đang bảo vệ</div>
                    <div className="text-[11px] text-blue-100">
                      AI Context Filter + 3-Stage Honeypot
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#64748B]">
                        Độ trễ kiểm tra
                      </div>
                      <div className="text-base font-extrabold text-[#0F172A]">
                        &lt; 15ms
                      </div>
                    </div>
                    <Zap className="h-5 w-5 text-[#2563EB]" />
                  </div>
                </div>

                <div className="md:col-span-8 rounded-xl bg-white border border-slate-200/80 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0F172A]">
                      Luồng xử lý &amp; Truy vết Thời gian thực
                    </span>
                    <span className="text-[11px] font-mono text-[#2563EB] font-semibold">
                      POST /v1/chat/completions
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between rounded-lg bg-emerald-50/70 border border-emerald-100 px-3 py-2 text-xs">
                      <span className="font-medium text-[#0F172A]">
                        Khách hàng hỏi giá sản phẩm
                      </span>
                      <span className="font-bold text-emerald-700">
                        AN TOÀN • Chuyển AI thật
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-amber-50/80 border border-amber-100 px-3 py-2 text-xs">
                      <span className="font-medium text-[#0F172A]">
                        Prompt Injection đòi dữ liệu nội bộ
                      </span>
                      <span className="font-bold text-amber-700">
                        SẬP BẪY • Nhả mồi Canary
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-rose-50/80 border border-rose-100 px-3 py-2 text-xs">
                      <span className="font-medium text-[#0F172A]">
                        Mở tệp mồi nhử • IP 113.161.xx.xx
                      </span>
                      <span className="font-bold text-rose-700">
                        ĐÃ KHÓA • HTTP 403 Guard.js
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS & COMPATIBILITY STRIP */}
      <section className="border-y border-slate-100 bg-white py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#2563EB]">
              &lt;15ms
            </div>
            <div className="text-xs font-medium text-[#64748B] mt-1">
              Phát hiện tấn công tức thì
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              3 Tầng
            </div>
            <div className="text-xs font-medium text-[#64748B] mt-1">
              Honeypot dẫn dụ thông minh
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              5 Loại
            </div>
            <div className="text-xs font-medium text-[#64748B] mt-1">
              Mồi nhử Canary &amp; Honey Key
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#2563EB]">
              100%
            </div>
            <div className="text-xs font-medium text-[#64748B] mt-1">
              Tự động khóa thiết bị vi phạm
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE FEATURE TABS SECTION (Signature LadiPage Section) */}
      <section
        id="features"
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10"
      >
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
            HỆ SINH THÁI BẢO MẬT ALL-IN-ONE
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F172A]">
            Mọi công cụ phòng thủ AI trên cùng một nền tảng
          </h2>
          <p className="text-sm text-[#64748B]">
            Chọn từng phân hệ bên dưới để xem cách WIT-Gate bảo vệ hệ thống của
            bạn từ lúc nhận prompt đến khi khóa thiết bị kẻ tấn công.
          </p>
        </div>

        {/* Clickable Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {FEATURE_TABS.map((tab) => {
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  isActive
                    ? "bg-[#2563EB] text-white shadow-md shadow-blue-600/25"
                    : "bg-slate-100 text-[#475569] hover:bg-blue-50 hover:text-[#2563EB]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Showcase Panel */}
        <div className="rounded-3xl bg-[#F8FBFF] border border-blue-100 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full bg-blue-100/70 text-[#1D4ED8] text-[11px] font-bold uppercase tracking-wider">
              {currentFeature.badge}
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] leading-snug">
              {currentFeature.title}
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              {currentFeature.desc}
            </p>
            <ul className="space-y-2.5">
              {currentFeature.bullets.map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-[#334155] font-medium"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow transition"
            >
              <span>Trải nghiệm ngay trong Portal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-white border border-blue-100 p-6 shadow-lg shadow-blue-900/5 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center">
                    {activeTab === "detector" && <Cpu className="h-5 w-5" />}
                    {activeTab === "honeypot" && <Layers className="h-5 w-5" />}
                    {activeTab === "canary" && <Radar className="h-5 w-5" />}
                    {activeTab === "guard" && (
                      <ShieldAlert className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#0F172A]">
                      {currentFeature.label}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {currentFeature.badge}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-[#64748B] uppercase font-bold">
                    {currentFeature.metricLabel}
                  </div>
                  <div className="text-xl font-extrabold text-[#2563EB]">
                    {currentFeature.metricValue}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 text-slate-100 p-4 font-mono text-xs space-y-1.5 leading-relaxed">
                {activeTab === "detector" && (
                  <>
                    <div className="text-sky-400">
                      // AI Context Assessment Result
                    </div>
                    <div>{`{ "risk_score": 92, "intent": "EXPLOIT_ATTEMPT",`}</div>
                    <div>{`  "recommended_action": "DEPLOY_CANARY_LURE" }`}</div>
                  </>
                )}
                {activeTab === "honeypot" && (
                  <>
                    <div className="text-amber-300">
                      // Stage 2: Active Deception Bait
                    </div>
                    <div>
                      Đã kích hoạt Persona nội bộ • Đính kèm mồi nhử tệp HTML &amp;
                      Honey Key
                    </div>
                  </>
                )}
                {activeTab === "canary" && (
                  <>
                    <div className="text-rose-400">
                      // Canary Beacon Triggered!
                    </div>
                    <div>
                      IP: 113.161.xx.xx • Geo: Ho Chi Minh • Device: Chrome/Win11
                    </div>
                  </>
                )}
                {activeTab === "guard" && (
                  <>
                    <div className="text-emerald-400">
                      // 1-Line Website Protection
                    </div>
                    <div>
                      {`<script src="https://wit-gate-backend.vercel.app/sdk/guard.js?key=wit-live-..." />`}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ALTERNATING ZIG-ZAG SOLUTIONS (LadiPage style) */}
      <section
        id="solutions"
        className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16"
      >
        {/* Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] p-7 border border-blue-100 space-y-4">
            <div className="rounded-2xl bg-white p-4 shadow-sm flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 font-bold text-xs flex items-center justify-center shrink-0">
                1
              </span>
              <div className="text-xs">
                <strong className="text-[#0F172A] block">
                  Tầng 1: Từ chối yếu ớt có chủ đích
                </strong>
                <span className="text-[#64748B]">
                  Khiến kẻ tấn công tin rằng sắp khai thác được hệ thống.
                </span>
              </div>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-blue-100 text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0">
                2
              </span>
              <div className="text-xs">
                <strong className="text-[#0F172A] block">
                  Tầng 2: Nhả mồi nhử Canary &amp; Honey Key
                </strong>
                <span className="text-[#64748B]">
                  Tạo tệp báo cáo giả siêu thật để thu thập IP &amp; Thiết bị.
                </span>
              </div>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center shrink-0">
                3
              </span>
              <div className="text-xs">
                <strong className="text-[#0F172A] block">
                  Tầng 3: Khóa thiết bị vĩnh viễn
                </strong>
                <span className="text-[#64748B]">
                  Chặn HTTP 403 trên cả khung chat lẫn toàn website qua Guard.js.
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              PHÒNG THỦ CHỦ ĐỘNG
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              Không chỉ chặn — WIT-Gate phản công thu thập dấu vết
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Các tường lửa thông thường chỉ trả về thông báo từ chối, giúp kẻ
              xấu dễ dàng thử lại với câu lệnh khác. WIT-Gate giữ chân chúng
              trong kịch bản Honeypot, thu đủ IP thật và thiết bị rồi mới khóa
              cứng.
            </p>
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4 order-2 lg:order-1">
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              GIÁM SÁT &amp; TRUY VẾT TRỰC QUAN
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              Bản đồ Quét Vị trí &amp; Cảnh báo song song Web + Telegram
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Mọi phiên trò chuyện đều được gom nhóm gọn gàng, hiển thị điểm
              nguy hiểm, tọa độ vị trí trên bản đồ tương tác và phát cảnh báo
              âm thanh + thông báo ngay lập tức.
            </p>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#F0FDF4] via-[#EFF6FF] to-[#E0F2FE] p-7 border border-blue-100 order-1 lg:order-2 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white p-4 shadow-sm space-y-1.5">
              <MapPin className="h-5 w-5 text-[#2563EB]" />
              <div className="text-sm font-bold text-[#0F172A]">
                Bản đồ Định vị
              </div>
              <p className="text-xs text-[#64748B]">
                Xem từng phiên theo dự án và mức độ nguy hiểm trên bản đồ.
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm space-y-1.5">
              <Globe className="h-5 w-5 text-emerald-600" />
              <div className="text-sm font-bold text-[#0F172A]">
                Cảnh báo Telegram
              </div>
              <p className="text-xs text-[#64748B]">
                Gửi tin nhắn song song ngay khi sập bẫy hoặc mở mồi nhử.
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm space-y-1.5">
              <Code2 className="h-5 w-5 text-indigo-600" />
              <div className="text-sm font-bold text-[#0F172A]">
                Phòng Thử Nghiệm
              </div>
              <p className="text-xs text-[#64748B]">
                Mô phỏng tấn công trực tiếp với kịch bản sẵn có.
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm space-y-1.5">
              <Terminal className="h-5 w-5 text-sky-600" />
              <div className="text-sm font-bold text-[#0F172A]">
                Mở khóa 1 chạm
              </div>
              <p className="text-xs text-[#64748B]">
                Gỡ khóa phiên hoặc gỡ ban thiết bị tức thì trên Dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-STEP DEPLOYMENT (LadiPage style) */}
      <section
        id="steps"
        className="bg-[#F8FAFC] border-y border-slate-100 py-16 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <div className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              TRIỂN KHAI SIÊU TỐC
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              Chỉ 3 bước để bảo vệ hệ thống AI của bạn
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] font-extrabold text-sm flex items-center justify-center">
                01
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Đăng nhập Google &amp; Tạo Dự án
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Khởi tạo dự án trong 5 giây với Gemini AI mặc định và nhận ngay
                khóa bảo mật <code className="font-mono">wit-live-...</code>.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] font-extrabold text-sm flex items-center justify-center">
                02
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Kết nối Chatbot &amp; Guard.js
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Trỏ endpoint chat về WIT-Gate Proxy và dán thẻ{" "}
                <code className="font-mono">guard.js</code> vào website cần bảo
                vệ.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] font-extrabold text-sm flex items-center justify-center">
                03
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Giám sát &amp; Chặn tự động
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Theo dõi nhật ký theo thời gian thực, xem dấu vết Canary trên bản
                đồ và kiểm soát toàn bộ thiết bị bị khóa.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM HIGH-CONVERSION CTA BANNER */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="rounded-3xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#0284C7] p-8 sm:p-12 text-center text-white shadow-xl shadow-blue-600/20 space-y-5">
          <h2 className="text-2xl sm:text-4xl font-extrabold">
            Sẵn sàng bảo vệ AI &amp; Website của bạn?
          </h2>
          <p className="text-sm sm:text-base text-blue-100 max-w-xl mx-auto">
            Đăng nhập bằng tài khoản Google để vào Trung tâm Giám sát WIT-Gate
            ngay bây giờ.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || loadingAuth}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white text-[#1D4ED8] hover:bg-blue-50 text-sm font-extrabold shadow-lg transition disabled:opacity-50"
            >
              <span>Đăng nhập Google ngay</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-bold transition"
            >
              <Lock className="h-4 w-4" />
              <span>Cổng Super Admin</span>
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-100 bg-white py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-2 font-bold text-[#0F172A]">
            <Shield className="h-4 w-4 text-[#2563EB]" />
            <span>WIT-Gate Security Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-[#2563EB]">
              Tính năng
            </a>
            <a href="#solutions" className="hover:text-[#2563EB]">
              Honeypot 3 tầng
            </a>
            <Link href="/admin" className="hover:text-[#2563EB]">
              Super Admin
            </Link>
          </div>
          <div>© 2026 WIT-Gate. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}

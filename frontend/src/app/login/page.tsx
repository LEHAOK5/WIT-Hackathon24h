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
          <Link href="/login" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1d87d1] text-white flex items-center justify-center shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-[#0F172A] leading-none">
                WIT-Gate
              </div>
              <div className="text-[11px] font-medium text-[#64748B] mt-0.5">
                AI Security, Honeypot &amp; Defense
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-[13px] font-semibold text-[#334155]">
            <a href="#problems" className="hover:text-[#1d87d1] transition">
              Vấn đề AI
            </a>
            <a href="#solutions" className="hover:text-[#1d87d1] transition">
              Giải pháp
            </a>
            <a href="#process" className="hover:text-[#1d87d1] transition">
              Quy trình 4 bước
            </a>
            <Link href="/admin" className="hover:text-[#1d87d1] transition">
              Super Admin
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 text-xs font-bold text-[#0F172A] hover:border-[#1d87d1] hover:text-[#1d87d1] transition"
            >
              <Lock className="h-3.5 w-3.5" />
              Cổng Admin
            </Link>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || loadingAuth}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1d87d1] hover:bg-[#166fae] text-white text-xs font-bold shadow-sm transition disabled:opacity-50"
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
      <section className="bg-gradient-to-b from-[#F8FAFC] to-white border-b border-slate-100 py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1290px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1d87d1]/10 text-[#1d87d1] text-xs font-bold tracking-wide">
              <ShieldCheck className="h-4 w-4" />
              NỀN TẢNG BẢO MẬT AI CHO DOANH NGHIỆP
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#0F172A] leading-[1.12]">
              Xây dựng hệ thống AI{" "}
              <span className="text-[#1d87d1]">
                an toàn trước mọi cuộc tấn công.
              </span>
            </h1>

            <p className="text-base text-[#475569] leading-relaxed max-w-2xl">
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

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={signingIn || loadingAuth}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#1d87d1] hover:bg-[#166fae] text-white text-sm font-bold shadow-lg shadow-[#1d87d1]/25 transition disabled:opacity-50"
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
                    : "Đăng nhập Google để bắt đầu"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0F172A] text-sm font-bold transition"
              >
                <Lock className="h-4 w-4 text-[#1d87d1]" />
                <span>Trang Super Admin</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 max-w-lg">
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                  &lt;15ms
                </div>
                <div className="text-[11px] text-[#64748B]">Độ trễ lọc AI</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#1d87d1]">
                  3 Tầng
                </div>
                <div className="text-[11px] text-[#64748B]">Đánh lừa chủ động</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                  100%
                </div>
                <div className="text-[11px] text-[#64748B]">Khóa thiết bị 403</div>
              </div>
            </div>
          </div>

          {/* Right Architecture Summary Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#0F172A] text-white p-6 sm:p-7 shadow-2xl space-y-5 border border-slate-800">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-widest text-[#38BDF8]">
                    WIT-GATE CORE SYSTEM
                  </div>
                  <div className="text-base font-bold mt-0.5">
                    Kiến trúc Phòng thủ Thời gian thực
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  ACTIVE
                </span>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 p-3.5 flex items-start gap-3">
                  <Cpu className="h-5 w-5 text-[#38BDF8] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold">
                      1. AI Context Assessment
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Đọc ngữ cảnh hội thoại, phân biệt chính xác người dùng thật
                      và hacker.
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 p-3.5 flex items-start gap-3">
                  <Layers className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold">
                      2. Multi-Stage Honeypot &amp; Canary
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Dẫn dụ hacker tải/mở tệp giả để thu thập IP thật, GeoIP,
                      thiết bị.
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 p-3.5 flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold">
                      3. Guard.js Toàn Website
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Tự động khóa toàn bộ website của bạn với thiết bị đã bị
                      ban.
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-black/40 border border-slate-800 p-3 font-mono text-[11px] text-sky-300 flex items-center justify-between">
                <span className="truncate">
                  POST /v1/chat/completions • Gemini Ready
                </span>
                <Activity className="h-4 w-4 text-emerald-400 shrink-0 ml-2" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: PROBLEMS GRID (Matches "Doanh nghiệp của bạn đang gặp vấn đề gì?") */}
      <section
        id="problems"
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-[1290px] mx-auto space-y-10"
      >
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-bold uppercase tracking-widest text-[#1d87d1]">
            THÁCH THỨC BẢO MẬT AI
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F172A]">
            Hệ thống AI của bạn đang gặp vấn đề gì?
          </h2>
          <p className="text-sm text-[#64748B]">
            Khi tích hợp Chatbot AI vào website bán hàng hoặc nội bộ, doanh
            nghiệp thường đối mặt với 6 rủi ro bảo mật phổ biến dưới đây.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PROBLEM_CARDS.map((item) => (
            <div
              key={item.num}
              className="rounded-2xl bg-[#F8FAFC] hover:bg-white border border-slate-200/80 hover:border-[#1d87d1]/40 p-6 transition-all hover:shadow-lg hover:shadow-slate-200/50 space-y-3"
            >
              <span className="inline-block font-mono text-xs font-extrabold text-[#1d87d1] bg-[#1d87d1]/10 px-2.5 py-1 rounded-md">
                {item.num}
              </span>
              <h3 className="text-base font-bold text-[#0F172A]">
                {item.title}
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: COMPREHENSIVE SOLUTIONS (Matches "GIẢI PHÁP TOÀN DIỆN CHO DOANH NGHIỆP") */}
      <section
        id="solutions"
        className="bg-[#F8FAFC] border-y border-slate-200/70 py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-[1290px] mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-widest text-[#1d87d1]">
                GIẢI PHÁP TOÀN DIỆN CHO HỆ THỐNG AI
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F172A]">
                4 trụ cột bảo vệ trong một nền tảng thống nhất
              </h2>
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="inline-flex items-center gap-2 text-xs font-bold text-[#1d87d1] hover:underline w-fit"
            >
              <span>Đăng nhập để cấu hình ngay</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CORE_SOLUTIONS.map((sol) => {
              const Icon = sol.icon;
              return (
                <div
                  key={sol.code}
                  className="rounded-2xl bg-white border border-slate-200/90 p-7 shadow-sm hover:shadow-md transition space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[#1d87d1]/10 text-[#1d87d1] flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-[11px] font-mono font-bold text-[#1d87d1]">
                          PILLAR {sol.code}
                        </div>
                        <h3 className="text-lg font-extrabold text-[#0F172A]">
                          {sol.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-[#475569] leading-relaxed">
                    {sol.desc}
                  </p>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-3">
                    {sol.points.map((pt) => (
                      <span
                        key={pt}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#334155]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#1d87d1]" />
                        {pt}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: 4-STEP SYSTEM (Matches WCG 4-step standardized process) */}
      <section
        id="process"
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-[1290px] mx-auto space-y-10"
      >
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="text-xs font-bold uppercase tracking-widest text-[#1d87d1]">
            WIT-GATE DEFENSE SYSTEM
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F172A]">
            Quy trình vận hành chuẩn hóa 4 bước
          </h2>
          <p className="text-sm text-[#64748B]">
            Tự động hóa hoàn toàn từ khâu phát hiện ý định tấn công đến khi khóa
            cứng thiết bị trên toàn bộ website.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROCESS_STEPS.map((st) => (
            <div
              key={st.step}
              className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 hover:border-[#1d87d1] transition"
            >
              <div className="text-xs font-mono font-extrabold text-[#1d87d1]">
                {st.step}
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">{st.title}</h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {st.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: ROADMAP / CTA BANNER (Matches "Nhận lộ trình số phù hợp với doanh nghiệp") */}
      <section className="pb-16 px-4 sm:px-6 lg:px-8 max-w-[1290px] mx-auto">
        <div className="rounded-3xl bg-[#0F172A] text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#38BDF8]">
              SẴN SÀNG TRIỂN KHAI NGAY
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              Nhận lá chắn bảo mật phù hợp cho hệ thống AI của bạn.
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Đăng nhập bằng Google để tạo dự án đầu tiên, nhận khóa{" "}
              <code className="font-mono text-[#38BDF8]">wit-live-...</code>,
              lấy thẻ <code className="font-mono text-[#38BDF8]">guard.js</code>{" "}
              và giám sát trực tiếp trên bản đồ truy vết.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || loadingAuth}
              className="w-full py-3.5 px-6 rounded-xl bg-[#1d87d1] hover:bg-[#166fae] text-white text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <span>Đăng nhập bằng Google</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/admin"
              className="w-full py-3.5 px-6 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition"
            >
              <Lock className="h-4 w-4 text-[#38BDF8]" />
              <span>Truy cập Super Admin</span>
            </Link>
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer className="border-t border-slate-200 bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1290px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-2.5 font-bold text-[#0F172A]">
            <Shield className="h-4 w-4 text-[#1d87d1]" />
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

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  KeyRound,
  Radar,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { NotificationCenter } from "@/components/NotificationCenter";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Trung tâm Giám sát",
    icon: Radar,
    description: "Theo dõi tấn công & truy vết",
  },
  {
    href: "/projects",
    label: "Dự án & Khóa API",
    icon: KeyRound,
    description: "Cấu hình AI & lấy mã nhúng",
  },
  {
    href: "/playground",
    label: "Phòng Thử Nghiệm",
    icon: Terminal,
    description: "Mô phỏng chat & kiểm tra bẫy",
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 lg:min-h-screen bg-navy-900/95 border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/10 border border-emerald-500/40 flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.2)] group-hover:border-emerald-400 transition">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white flex items-center gap-2">
                WIT-Gate
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Lá chắn AI &amp; Bẫy mật chủ động
              </p>
            </div>
          </Link>

          <div className="flex lg:hidden items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Hoạt động
            </div>
            <NotificationCenter />
          </div>
        </div>

        <nav className="p-3.5 flex lg:flex-col gap-1.5 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3.5 px-3.5 py-3 rounded-xl border transition-all shrink-0 ${
                  isActive
                    ? "bg-gradient-to-r from-emerald-500/15 to-slate-800/80 border-emerald-500/40 text-white shadow-[0_0_20px_rgba(16,185,129,0.08)]"
                    : "bg-transparent border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-800/40"
                }`}
              >
                <div
                  className={`p-2 rounded-lg border transition ${
                    isActive
                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                      : "bg-navy-950/60 border-slate-800 text-slate-500 group-hover:text-slate-300"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-tight">
                    {item.label}
                  </div>
                  <div className="hidden lg:block text-[11px] text-slate-400 truncate mt-0.5">
                    {item.description}
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto p-4 border-t border-slate-800/80">
          <div className="rounded-xl bg-navy-950/90 border border-slate-800/90 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-emerald-400" />
                Hệ thống Phòng thủ
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                TRỰC TUYẾN
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Bộ lọc 2 tầng (Regex + Gemini) • Khóa phiên bẫy 24 giờ trên Redis.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="hidden lg:flex items-center justify-between px-8 py-3.5 bg-navy-900/60 border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-30">
          <div className="text-xs text-slate-400 flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-md bg-navy-950 border border-slate-800 text-emerald-300 font-mono">
              POST /v1/chat/completions
            </span>
            <span>Cổng trung gian tương thích chuẩn OpenAI SDK</span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              An toàn (AI thật)
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Đang bị bẫy (Honeypot)
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/15 text-red-400 border border-red-500/40 font-medium animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              Đã cắn mồi (Canary)
            </span>
            <div className="pl-2.5 border-l border-slate-800">
              <NotificationCenter />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

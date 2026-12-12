"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Check,
  Compass,
  FlaskConical,
  KeyRound,
  Radar,
  Terminal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NotificationCenter } from "@/components/NotificationCenter";
import { usePortal } from "@/components/PortalContext";
import { API_BASE_URL } from "@/lib/api";

function HexLogo() {
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8" aria-hidden="true">
      {/* 6 outer white dots in hexagon */}
      <circle cx="18" cy="5" r="3.2" fill="#FFFFFF" />
      <circle cx="29.3" cy="11.5" r="3.2" fill="#FFFFFF" />
      <circle cx="29.3" cy="24.5" r="3.2" fill="#FFFFFF" />
      <circle cx="18" cy="31" r="3.2" fill="#FFFFFF" />
      <circle cx="6.7" cy="24.5" r="3.2" fill="#FFFFFF" />
      <circle cx="6.7" cy="11.5" r="3.2" fill="#FFFFFF" />
      {/* Center orange dot */}
      <circle cx="18" cy="18" r="3.8" fill="#F58634" />
    </svg>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "overview";

  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    soundEnabled,
    setSoundEnabled,
  } = usePortal();

  const [copiedEndpoint, setCopiedEndpoint] = useState(false);

  const handleCopyEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(`${API_BASE_URL}/v1/chat/completions`);
      setCopiedEndpoint(true);
      setTimeout(() => setCopiedEndpoint(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const sidebarItems = [
    {
      href: "/",
      label: "GIÁM SÁT",
      icon: Compass,
      active: pathname === "/" && currentTab !== "canaries",
    },
    {
      href: "/?tab=canaries",
      label: "MỒI NHỬ",
      icon: Radar,
      active: pathname === "/" && currentTab === "canaries",
    },
    {
      href: "/projects",
      label: "DỰ ÁN",
      icon: KeyRound,
      active: pathname.startsWith("/projects"),
    },
    {
      href: "/playground",
      label: "THỬ NGHIỆM",
      icon: FlaskConical,
      active: pathname.startsWith("/playground"),
    },
  ];

  const headerTabs = [
    {
      href: "/",
      label: "TỔNG QUAN",
      active: pathname === "/" && currentTab === "overview",
    },
    {
      href: "/?tab=logs",
      label: "NHẬT KÝ",
      active: pathname === "/" && currentTab === "logs",
    },
    {
      href: "/playground",
      label: "PHÒNG LAB",
      active: pathname.startsWith("/playground"),
    },
  ];

  return (
    <div className="min-h-screen bg-[#2E4455] flex flex-col md:flex-row">
      {/* Mini Sidebar (Desktop 88px fixed, Mobile horizontal top bar) */}
      <aside className="w-full md:w-[88px] md:min-h-screen bg-[#2E4455] flex md:flex-col items-center justify-between px-4 py-3 md:py-5 md:px-0 shrink-0">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex md:flex-col items-center gap-2 md:gap-1.5 group"
        >
          <HexLogo />
          <span className="text-[11px] font-bold tracking-tight text-white">
            WIT-Gate
          </span>
        </Link>

        {/* 4 Navigation Items */}
        <nav className="flex md:flex-col items-center gap-2 sm:gap-3 md:gap-5">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center gap-1.5 group"
              >
                <div
                  className={`w-9 h-9 md:w-11 md:h-11 rounded-full flex items-center justify-center transition-all ${
                    item.active
                      ? "bg-white text-[#2E4455] shadow-md"
                      : "text-white/60 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-4 w-4 md:h-5 md:w-5" />
                </div>
                <span
                  className={`hidden md:block text-[9.5px] tracking-[0.08em] uppercase transition ${
                    item.active
                      ? "font-bold text-white"
                      : "font-medium text-white/60 group-hover:text-white/90"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Controls: Sound + Avatar */}
        <div className="flex md:flex-col items-center gap-2.5 md:gap-3">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={
              soundEnabled
                ? "Tắt âm thanh cảnh báo"
                : "Bật âm thanh cảnh báo"
            }
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-white/50" />
            )}
          </button>

          <div
            className="hidden md:flex w-10 h-10 rounded-xl items-center justify-center text-xs font-bold text-white shadow-md"
            style={{
              background: "linear-gradient(135deg, #F58634 0%, #E05D3A 100%)",
            }}
            title="WIT-Gate Admin"
          >
            WG
          </div>
        </div>
      </aside>

      {/* Right Column: Top Header + Rounded White Main Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Seamless Header (64px) */}
        <header className="h-16 px-4 sm:px-6 flex items-center justify-between gap-3 bg-[#2E4455]">
          {/* Left: Endpoint pill */}
          <button
            type="button"
            onClick={handleCopyEndpoint}
            title="Bấm để sao chép Endpoint"
            className="hidden sm:inline-flex items-center gap-2.5 text-left group"
          >
            <span className="w-7 h-7 rounded-full bg-white text-[#2E4455] flex items-center justify-center shadow-sm group-hover:scale-105 transition">
              {copiedEndpoint ? (
                <Check className="h-3.5 w-3.5 text-[#1B8083]" />
              ) : (
                <Terminal className="h-3.5 w-3.5" />
              )}
            </span>
            <span className="font-mono text-xs text-white/85 group-hover:text-white transition">
              {copiedEndpoint ? "Đã chép Endpoint!" : "POST /v1/chat/completions"}
            </span>
          </button>

          {/* Center: 3 Horizontal Tabs */}
          <div className="flex items-center gap-5 sm:gap-7">
            {headerTabs.map((tab) => (
              <Link
                key={tab.label}
                href={tab.href}
                className={`text-xs tracking-[0.08em] uppercase transition ${
                  tab.active
                    ? "font-bold text-white"
                    : "font-medium text-white/55 hover:text-white/90"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>

          {/* Right: Project Selector Pill + Notification Bell + Team WIT Avatars */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              aria-label="Chọn dự án"
              className="max-w-[150px] sm:max-w-[200px] bg-white/10 hover:bg-white/15 text-white text-xs font-medium rounded-full px-3.5 py-2 border border-white/10 focus:outline-none focus:border-white/40 truncate cursor-pointer"
            >
              {projects.length === 0 && (
                <option value="" className="text-slate-900">
                  Chưa có dự án
                </option>
              )}
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="text-slate-900">
                  {p.name}
                </option>
              ))}
            </select>

            <NotificationCenter />

            {/* Overlapping Team WIT Avatars */}
            <div
              className="hidden lg:flex items-center -space-x-2 pl-1"
              title="Team WIT"
            >
              <span className="w-7 h-7 rounded-full bg-[#1B8083] border-2 border-[#2E4455] text-[10px] font-bold text-white flex items-center justify-center">
                W
              </span>
              <span className="w-7 h-7 rounded-full bg-[#F58634] border-2 border-[#2E4455] text-[10px] font-bold text-white flex items-center justify-center">
                I
              </span>
              <span className="w-7 h-7 rounded-full bg-slate-600 border-2 border-[#2E4455] text-[10px] font-bold text-white flex items-center justify-center">
                T
              </span>
            </div>
          </div>
        </header>

        {/* Main White Canvas */}
        <main className="flex-1 bg-white rounded-t-[28px] md:rounded-[28px] md:mr-4 md:mb-4 p-5 sm:p-7 lg:p-8 shadow-sm min-w-0">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#2E4455] flex items-center justify-center text-white text-sm">
          Đang tải WIT-Gate...
        </div>
      }
    >
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}

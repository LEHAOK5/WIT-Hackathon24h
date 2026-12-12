"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  CreditCard,
  FlaskConical,
  Globe,
  LayoutGrid,
  Radar,
  Search,
  Shield,
  ShieldAlert,
  Terminal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NotificationCenter } from "@/components/NotificationCenter";
import { usePortal } from "@/components/PortalContext";
import { API_BASE_URL, fetchProjectCanaries } from "@/lib/api";
import { CanaryToken } from "@/lib/types";

const PASTEL_AVATARS = [
  "bg-[#D9F7F6] text-[#105E62]",
  "bg-[#E8E4FA] text-[#4B3B9B]",
  "bg-[#FFE6E7] text-[#FF5A5F]",
  "bg-[#E2F8EC] text-[#2ECC71]",
];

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
  const [canaries, setCanaries] = useState<CanaryToken[]>([]);
  const [canarySearchOpen, setCanarySearchOpen] = useState(false);
  const [canarySearch, setCanarySearch] = useState("");

  const loadRightPanelCanaries = useCallback(async () => {
    if (!selectedProjectId) {
      setCanaries([]);
      return;
    }
    try {
      const list = await fetchProjectCanaries(selectedProjectId);
      setCanaries(list);
    } catch {
      // Ignore transient errors
    }
  }, [selectedProjectId]);

  useEffect(() => {
    loadRightPanelCanaries();
    const timer = setInterval(loadRightPanelCanaries, 2000);
    return () => clearInterval(timer);
  }, [loadRightPanelCanaries]);

  const handleCopyEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(`${API_BASE_URL}/v1/chat/completions`);
      setCopiedEndpoint(true);
      setTimeout(() => setCopiedEndpoint(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const navItems = [
    {
      href: "/",
      label: "Tổng quan Giám sát",
      icon: LayoutGrid,
      active: pathname === "/" && currentTab === "overview",
    },
    {
      href: "/?tab=logs",
      label: "Nhật ký & Bẫy",
      icon: ShieldAlert,
      active: pathname === "/" && currentTab === "logs",
    },
    {
      href: "/?tab=canaries",
      label: "Mồi nhử Canary",
      icon: Radar,
      active: pathname === "/" && currentTab === "canaries",
    },
    {
      href: "/projects",
      label: "Dự án & Khóa API",
      icon: CreditCard,
      active: pathname.startsWith("/projects"),
    },
    {
      href: "/playground",
      label: "Phòng Thử Nghiệm",
      icon: FlaskConical,
      active: pathname.startsWith("/playground"),
    },
  ];

  const triggeredCount = canaries.filter((c) => c.is_triggered).length;
  const filteredCanaries = canaries
    .filter((c) => {
      if (!canarySearch.trim()) return true;
      const q = canarySearch.toLowerCase();
      return (
        c.token_value.toLowerCase().includes(q) ||
        (c.session_id || "").toLowerCase().includes(q) ||
        (c.triggered_ip || "").toLowerCase().includes(q)
      );
    })
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F2EFFA] p-2 sm:p-4 lg:p-6 pb-24 lg:pb-6 flex items-start gap-4 lg:gap-5 max-w-[1600px] mx-auto">
      {/* Floating Pill Mini Sidebar (Desktop Fixed/Sticky) */}
      <aside className="hidden lg:flex lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] flex-col items-center justify-between py-5 px-2.5 w-[68px] rounded-full bg-[#4B3B9B] shadow-[0_20px_40px_-12px_rgba(75,59,155,0.45)] shrink-0">
        {/* Top Brand Dot */}
        <Link
          href="/"
          title="WIT-Gate"
          className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-white font-bold text-xs tracking-tight hover:bg-white/25 transition"
        >
          WG
        </Link>

        {/* Center Navigation Icons */}
        <nav className="flex flex-col items-center gap-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                title={item.label}
                className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                  item.active
                    ? "bg-white/20 text-white shadow-sm"
                    : "text-white/55 hover:text-white hover:bg-white/10"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.active && (
                  <span className="absolute right-1.5 top-2 w-1.5 h-1.5 rounded-full bg-[#38D9D6]" />
                )}
              </Link>
            );
          })}

          {/* Terminal / Copy Endpoint Button */}
          <button
            type="button"
            onClick={handleCopyEndpoint}
            title="Sao chép Endpoint POST /v1/chat/completions"
            className="w-11 h-11 rounded-full flex items-center justify-center text-white/55 hover:text-white hover:bg-white/10 transition"
          >
            {copiedEndpoint ? (
              <Check className="h-5 w-5 text-[#38D9D6]" />
            ) : (
              <Terminal className="h-5 w-5" />
            )}
          </button>
        </nav>

        {/* Bottom Indicator */}
        <div
          className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
          title="Defense Engine Online"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#2ECC71] animate-pulse" />
        </div>
      </aside>

      {/* Main 2-Column Soft UI Frame */}
      <div className="flex-1 rounded-[28px] overflow-hidden shadow-[0_12px_32px_-8px_rgba(75,59,155,0.12)] grid grid-cols-1 xl:grid-cols-12 min-w-0 bg-white">
        {/* Left/Center Main Canvas (9 cols) */}
        <div className="xl:col-span-9 fintech-canvas-bg p-5 sm:p-7 lg:p-8 flex flex-col min-w-0">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1A1A2E] tracking-tight">
                Chào mừng trở lại, Team WIT!
              </h1>
              <button
                type="button"
                onClick={handleCopyEndpoint}
                className="mt-1.5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3F2F8] hover:bg-[#EDEAF8] text-[11px] font-mono text-[#4B3B9B] font-semibold transition"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#2ECC71]" />
                {copiedEndpoint
                  ? "Đã sao chép Endpoint!"
                  : "POST /v1/chat/completions"}
              </button>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                aria-label="Chọn dự án"
                className="bg-[#F3F2F8] hover:bg-[#EDEAF8] text-[#1A1A2E] text-xs font-semibold rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#4B3B9B] cursor-pointer max-w-[200px] truncate"
              >
                {projects.length === 0 && (
                  <option value="">Chưa có dự án</option>
                )}
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <Link
                href="/playground"
                title="Mở nhanh Phòng Thử Nghiệm"
                className="w-10 h-10 rounded-xl bg-[#4B3B9B] hover:bg-[#3D2F82] text-white flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(75,59,155,0.45)] transition shrink-0"
              >
                <FlaskConical className="h-4 w-4" />
              </Link>

              {/* Mobile notification controls */}
              <div className="flex xl:hidden items-center gap-2">
                <NotificationCenter />
              </div>
            </div>
          </header>

          {/* Main Page Content */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>

        {/* Right Lavender Panel (3 cols) */}
        <aside className="xl:col-span-3 bg-gradient-to-b from-[#EDEAF8] to-[#F2EFFA] p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            {/* Right Header: Sound + Bell + Orange Avatar */}
            <div className="hidden xl:flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={
                  soundEnabled
                    ? "Tắt âm thanh cảnh báo"
                    : "Bật âm thanh cảnh báo"
                }
                className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(75,59,155,0.16)] hover:scale-105 transition"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#4B3B9B]" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#8E8EA9]" />
                )}
              </button>

              <NotificationCenter />

              <div
                className="w-10 h-10 rounded-xl bg-[#F97316] text-white font-bold text-xs flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(249,115,22,0.4)]"
                title="Team WIT"
              >
                WT
              </div>
            </div>

            {/* Truy vết Canary Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#1A1A2E]">
                    Truy vết Canary
                  </h2>
                  <p className="text-xs text-[#8E8EA9] tabular-nums">
                    {triggeredCount} đã cắn câu / {canaries.length} mồi
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setCanarySearchOpen((v) => !v)}
                  title="Tìm kiếm mồi nhử / IP"
                  className="w-9 h-9 rounded-xl bg-white text-[#4B3B9B] flex items-center justify-center shadow-sm hover:scale-105 transition"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>

              {canarySearchOpen && (
                <input
                  type="text"
                  value={canarySearch}
                  onChange={(e) => setCanarySearch(e.target.value)}
                  placeholder="Tìm token, phiên hoặc IP..."
                  className="w-full bg-white rounded-xl px-3.5 py-2 text-xs text-[#1A1A2E] placeholder:text-[#8E8EA9] focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
                />
              )}

              {/* Directory-style Canary List */}
              <div className="space-y-2.5">
                {filteredCanaries.length === 0 ? (
                  <div className="rounded-[18px] bg-white/70 p-4 text-center text-xs text-[#8E8EA9]">
                    Chưa có mồi nhử nào được phát hành.
                  </div>
                ) : (
                  filteredCanaries.map((c, idx) => {
                    const avatarStyle =
                      PASTEL_AVATARS[idx % PASTEL_AVATARS.length];
                    const geo = c.geo_info || {};
                    const loc = [geo.city, geo.country]
                      .filter(Boolean)
                      .join(", ");
                    return (
                      <Link
                        key={c.id}
                        href="/?tab=canaries"
                        className="flex items-center gap-3 p-2.5 rounded-[16px] bg-white/70 hover:bg-white transition shadow-[0_4px_16px_-6px_rgba(75,59,155,0.08)]"
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                            c.is_triggered
                              ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                              : avatarStyle
                          }`}
                        >
                          {c.is_triggered ? (
                            <Globe className="h-4 w-4 animate-pulse" />
                          ) : (
                            (c.session_id || "CN").slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#1A1A2E] font-mono truncate">
                            {c.is_triggered
                              ? c.triggered_ip || c.token_value
                              : c.token_value}
                          </div>
                          <div className="text-[11px] text-[#8E8EA9] truncate">
                            {c.is_triggered
                              ? `${loc || "Đã cắn câu"} ${
                                  geo.org ? `• ${geo.org}` : ""
                                }`
                              : `Phiên: ${c.session_id || "—"}`}
                          </div>
                        </div>
                        {c.is_triggered && (
                          <span className="w-2 h-2 rounded-full bg-[#FF5A5F] shrink-0 animate-pulse" />
                        )}
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Bottom Quick Action Card */}
          <div className="rounded-[18px] bg-white p-4 shadow-[0_12px_32px_-8px_rgba(75,59,155,0.14)] space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EDEAF8] text-[#4B3B9B] flex items-center justify-center shrink-0">
                <Shield className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-[#1A1A2E] leading-relaxed">
                Thử mô phỏng tấn công Prompt Injection trực tiếp
              </p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] font-medium text-[#8E8EA9]">
                Phòng Thử Nghiệm
              </span>
              <Link
                href="/playground"
                className="w-9 h-9 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white flex items-center justify-center shadow-md transition"
                title="Đi tới Phòng Thử Nghiệm"
              >
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Floating Pill Bar */}
      <nav className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#4B3B9B] shadow-2xl">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              title={item.label}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                item.active
                  ? "bg-white/20 text-white"
                  : "text-white/60 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F2EFFA] flex items-center justify-center text-[#4B3B9B] text-sm font-semibold">
          Đang tải WIT-Gate...
        </div>
      }
    >
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}

"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  CreditCard,
  FlaskConical,
  Globe,
  LayoutGrid,
  Lock,
  LogOut,
  MapPin,
  Radar,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "overview";
  const isStandaloneRoute = pathname === "/login" || pathname.startsWith("/admin");

  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    soundEnabled,
    setSoundEnabled,
    currentUser,
    loadingAuth,
    signOut,
  } = usePortal();

  useEffect(() => {
    if (isStandaloneRoute) return;
    if (!loadingAuth && !currentUser) {
      router.replace("/login");
    }
  }, [isStandaloneRoute, loadingAuth, currentUser, router]);

  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [canaries, setCanaries] = useState<CanaryToken[]>([]);
  const [canarySearchOpen, setCanarySearchOpen] = useState(false);
  const [canarySearch, setCanarySearch] = useState("");
  const canaryCacheRef = useRef<Record<string, CanaryToken[]>>({});
  const activeProjRef = useRef<string>(selectedProjectId);
  activeProjRef.current = selectedProjectId;

  const selectedProject =
    projects.find((p) => p.id === selectedProjectId) || null;

  const loadRightPanelCanaries = useCallback(async (projId: string) => {
    if (!projId) {
      setCanaries([]);
      return;
    }
    try {
      const list = await fetchProjectCanaries(projId);
      canaryCacheRef.current[projId] = list;
      if (activeProjRef.current === projId) {
        setCanaries(list);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    if (!selectedProjectId) {
      setCanaries([]);
      return;
    }
    // Instant cache display on project switch
    setCanaries(canaryCacheRef.current[selectedProjectId] || []);
    loadRightPanelCanaries(selectedProjectId);
    const timer = setInterval(
      () => loadRightPanelCanaries(selectedProjectId),
      2000
    );
    return () => clearInterval(timer);
  }, [selectedProjectId, loadRightPanelCanaries]);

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
      href: "/?tab=banned",
      label: "Thiết bị bị khóa",
      icon: Lock,
      active: pathname === "/" && currentTab === "banned",
    },
    {
      href: "/map",
      label: "Bản đồ Quét Vị trí",
      icon: MapPin,
      active: pathname.startsWith("/map"),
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

  const projectCanaries = canaries.filter(
    (c) => !selectedProjectId || c.project_id === selectedProjectId
  );

  // Deduplicate by session_id (prioritize triggered sessions first) so the right panel stays clean per project
  const sessionCanaries = Object.values(
    projectCanaries.reduce<Record<string, CanaryToken>>((acc, c) => {
      const sid = c.session_id || c.id;
      const existing = acc[sid];
      if (!existing || (c.is_triggered && !existing.is_triggered)) {
        acc[sid] = c;
      }
      return acc;
    }, {})
  ).sort((a, b) => Number(b.is_triggered) - Number(a.is_triggered));

  const triggeredCount = projectCanaries.filter((c) => c.is_triggered).length;
  const filteredCanaries = sessionCanaries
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

  if (isStandaloneRoute) {
    return <>{children}</>;
  }

  if (loadingAuth || !currentUser) {
    return (
      <div className="min-h-screen bg-[#F2EFFA] flex items-center justify-center p-6">
        <div className="rounded-[24px] bg-white px-8 py-6 shadow-[0_16px_34px_-10px_rgba(75,59,155,0.18)] text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#4B3B9B] text-white flex items-center justify-center mx-auto font-bold text-xs">
            WG
          </div>
          <div className="text-sm font-bold text-[#1A1A2E]">
            Đang kiểm tra phiên đăng nhập...
          </div>
          <div className="text-xs text-[#8E8EA9]">
            Vui lòng đăng nhập tài khoản trước khi sử dụng WIT-Gate.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EFFA] p-2 sm:p-4 lg:p-6 pb-24 lg:pb-6 flex items-start gap-4 lg:gap-5 max-w-[1600px] mx-auto">
      {/* Floating Pill Mini Sidebar (Desktop Fixed/Sticky with 3D Clay Depth) */}
      <aside className="hidden lg:flex lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] flex-col items-center justify-between py-5 px-2.5 w-[70px] rounded-full bg-gradient-to-b from-[#5544AD] to-[#42338C] shadow-[0_22px_46px_-10px_rgba(75,59,155,0.55),inset_0_1px_1px_rgba(255,255,255,0.3)] shrink-0 z-30">
        {/* Top Brand Badge */}
        <Link
          href="/"
          title="WIT-Gate — Cổng Bảo Vệ AI"
          className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center text-white font-bold text-xs tracking-tight hover:bg-white/25 transition shadow-inner"
        >
          WG
        </Link>

        {/* Center Navigation Icons with Floating Labels */}
        <nav className="flex flex-col items-center gap-2.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                title={item.label}
                className={`group relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 ${
                  item.active
                    ? "bg-white text-[#4B3B9B] shadow-[0_8px_18px_-4px_rgba(0,0,0,0.28)] scale-105"
                    : "text-white/65 hover:text-white hover:bg-white/15"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.active && (
                  <span className="absolute -right-0.5 top-1 w-2.5 h-2.5 rounded-full bg-[#38D9D6] border-2 border-[#4B3B9B]" />
                )}
                {/* Hover Tooltip Label */}
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute left-14 px-3 py-1.5 rounded-xl bg-[#1E1B4B] text-white text-[11px] font-semibold whitespace-nowrap shadow-lg z-50">
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Terminal / Copy Endpoint Button */}
          <button
            type="button"
            onClick={handleCopyEndpoint}
            title="Sao chép Endpoint POST /v1/chat/completions"
            className="group relative w-11 h-11 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/15 transition"
          >
            {copiedEndpoint ? (
              <Check className="h-5 w-5 text-[#38D9D6]" />
            ) : (
              <Terminal className="h-5 w-5" />
            )}
            <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute left-14 px-3 py-1.5 rounded-xl bg-[#1E1B4B] text-white text-[11px] font-semibold whitespace-nowrap shadow-lg z-50">
              {copiedEndpoint ? "Đã chép Endpoint!" : "Sao chép Endpoint API"}
            </span>
          </button>
        </nav>

        {/* Bottom Indicator */}
        <div
          className="group relative w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
          title="Hệ thống đang trực tuyến"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#2ECC71] animate-pulse" />
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-150 absolute left-14 px-3 py-1.5 rounded-xl bg-[#1E1B4B] text-white text-[11px] font-semibold whitespace-nowrap shadow-lg z-50">
            Hệ thống bảo vệ đang bật
          </span>
        </div>
      </aside>

      {/* Main 2-Column 3D Soft UI Frame */}
      <div className="flex-1 rounded-[28px] overflow-hidden shadow-[0_24px_60px_-14px_rgba(75,59,155,0.22),0_6px_18px_-6px_rgba(26,26,46,0.08)] border border-white/80 grid grid-cols-1 xl:grid-cols-12 min-w-0 bg-white">
        {/* Left/Center Main Canvas (9 cols) */}
        <div className="xl:col-span-9 fintech-canvas-bg p-5 sm:p-7 lg:p-8 flex flex-col min-w-0">
          {/* Elevated Balanced Header */}
          <header className="rounded-[22px] bg-white border border-white/95 shadow-[0_14px_32px_-10px_rgba(75,59,155,0.18),0_2px_8px_-2px_rgba(26,26,46,0.04)] px-5 py-3.5 mb-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#4B3B9B] via-[#5B49B6] to-[#38D9D6]/80 text-white flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(75,59,155,0.5)] shrink-0">
                <Shield className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h1 className="text-base sm:text-lg font-bold text-[#1A1A2E] tracking-tight truncate">
                    Chào mừng trở lại, {currentUser?.full_name || "Team WIT"}!
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2ECC71]/12 text-[#15803D] text-[10px] font-bold shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2ECC71] animate-pulse" />
                    Trực tuyến
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={handleCopyEndpoint}
                    title="Bấm để sao chép Endpoint"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#F4F2FB] hover:bg-[#EDEAF8] text-[11px] font-mono text-[#4B3B9B] font-semibold transition"
                  >
                    <Terminal className="h-3 w-3 text-[#4B3B9B]" />
                    {copiedEndpoint
                      ? "Đã sao chép Endpoint!"
                      : "POST /v1/chat/completions"}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 self-start md:self-auto shrink-0">
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                aria-label="Chọn dự án"
                className="bg-[#F4F2FB] hover:bg-[#EDEAF8] text-[#1A1A2E] text-xs font-bold rounded-xl px-3.5 py-2.5 border border-[#4B3B9B]/10 focus:outline-none focus:ring-2 focus:ring-[#4B3B9B] cursor-pointer max-w-[180px] truncate shadow-sm"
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
                href="/map"
                title="Bản đồ quét vị trí kẻ tấn công"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#F4F2FB] hover:bg-[#EDEAF8] text-[#4B3B9B] text-xs font-bold shadow-sm transition shrink-0"
              >
                <MapPin className="h-4 w-4 text-[#FF5A5F]" />
                <span className="hidden sm:inline">Bản đồ</span>
              </Link>

              <Link
                href="/playground"
                title="Mở nhanh Phòng Thử Nghiệm"
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#4B3B9B] to-[#3D2F82] text-white flex items-center justify-center shadow-[0_8px_18px_-4px_rgba(75,59,155,0.5)] hover:-translate-y-0.5 transition shrink-0"
              >
                <FlaskConical className="h-4 w-4" />
              </Link>

              <div className="flex xl:hidden items-center gap-2">
                <NotificationCenter />
              </div>
            </div>
          </header>

          {/* Main Page Content */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>

        {/* Right Lavender Panel (3 cols) */}
        <aside className="xl:col-span-3 bg-gradient-to-b from-[#EDEAF8] to-[#F2EFFA] p-5 sm:p-6 flex flex-col justify-between gap-6 border-l border-white/60">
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
                className="w-10 h-10 rounded-xl bg-white border border-white/90 flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(75,59,155,0.2)] hover:-translate-y-0.5 transition"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#4B3B9B]" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#8E8EA9]" />
                )}
              </button>

              <NotificationCenter />

              <Link
                href="/admin"
                title="Trang Quản trị Lập trình viên (Super Admin)"
                className="w-10 h-10 rounded-xl bg-white border border-white/90 flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(75,59,155,0.2)] hover:-translate-y-0.5 transition text-[#4B3B9B]"
              >
                <ShieldCheck className="h-4 w-4" />
              </Link>

              {currentUser ? (
                <div className="flex items-center gap-1.5">
                  {currentUser.avatar_url ? (
                    <img
                      src={currentUser.avatar_url}
                      alt={currentUser.full_name || currentUser.email}
                      title={`${currentUser.full_name || ""} (${currentUser.email})`}
                      className="w-10 h-10 rounded-xl object-cover shadow-[0_10px_22px_-6px_rgba(75,59,155,0.3)] border border-white"
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white font-bold text-xs flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(249,115,22,0.45)]"
                      title={currentUser.email}
                    >
                      {(currentUser.full_name || currentUser.email).slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      router.replace("/login");
                    }}
                    title="Đăng xuất"
                    className="w-10 h-10 rounded-xl bg-white border border-white/90 flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(75,59,155,0.2)] hover:text-[#FF5A5F] transition text-[#8E8EA9]"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  title="Đăng nhập bằng Google"
                  className="px-3 h-10 rounded-xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white font-bold text-xs flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(249,115,22,0.45)]"
                >
                  Đăng nhập
                </Link>
              )}
            </div>

            {/* Truy vết Canary Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#1A1A2E]">
                    Truy vết Canary
                  </h2>
                  <p className="text-xs text-[#8E8EA9] tabular-nums truncate max-w-[175px]">
                    {selectedProject ? `${selectedProject.name} • ` : ""}
                    {triggeredCount} cắn câu / {projectCanaries.length} mồi
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Link
                    href="/map"
                    title="Mở bản đồ quét vị trí tổng hợp"
                    className="w-9 h-9 rounded-xl bg-white text-[#FF5A5F] flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(75,59,155,0.18)] hover:-translate-y-0.5 transition"
                  >
                    <MapPin className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCanarySearchOpen((v) => !v)}
                    title="Tìm kiếm mồi nhử / IP"
                    className="w-9 h-9 rounded-xl bg-white text-[#4B3B9B] flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(75,59,155,0.18)] hover:-translate-y-0.5 transition"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {canarySearchOpen && (
                <input
                  type="text"
                  value={canarySearch}
                  onChange={(e) => setCanarySearch(e.target.value)}
                  placeholder="Tìm token, phiên hoặc IP..."
                  className="w-full bg-white rounded-xl px-3.5 py-2 text-xs text-[#1A1A2E] placeholder:text-[#8E8EA9] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
                />
              )}

              {/* Directory-style Canary List */}
              <div className="space-y-2.5">
                {filteredCanaries.length === 0 ? (
                  <div className="rounded-[18px] bg-white/80 p-4 text-center text-xs text-[#8E8EA9] shadow-sm">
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
                        href="/map"
                        className="flex items-center gap-3 p-2.5 rounded-[16px] bg-white/85 hover:bg-white transition-all duration-200 border border-white/80 shadow-[0_8px_20px_-8px_rgba(75,59,155,0.14)] hover:-translate-y-0.5"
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
                              ? `${loc || "Đã cắn câu"} • ${c.session_id || ""}`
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

          {/* Bottom 3D Quick Action Card */}
          <div className="rounded-[18px] bg-white p-4 border border-white/90 shadow-[0_14px_32px_-8px_rgba(75,59,155,0.2),0_4px_10px_-4px_rgba(26,26,46,0.06)] space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EDEAF8] text-[#4B3B9B] flex items-center justify-center shrink-0">
                <MapPin className="h-5 w-5 text-[#FF5A5F]" />
              </div>
              <p className="text-xs font-semibold text-[#1A1A2E] leading-relaxed">
                Xem bản đồ quét vị trí tổng hợp của tất cả kẻ tấn công
              </p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] font-medium text-[#8E8EA9]">
                Bản đồ Định vị
              </span>
              <Link
                href="/map"
                className="w-9 h-9 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white flex items-center justify-center shadow-md hover:scale-105 transition"
                title="Mở Bản đồ Quét Vị trí"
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
                  ? "bg-white text-[#4B3B9B]"
                  : "text-white/65 hover:text-white"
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

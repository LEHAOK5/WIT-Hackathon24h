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
  "bg-sky-50 text-blue-700",
  "bg-blue-50 text-[#1565C0]",
  "bg-rose-50 text-rose-600",
  "bg-emerald-50 text-emerald-700",
];

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "overview";
  const isStandaloneRoute =
    pathname === "/" || pathname === "/login" || pathname.startsWith("/admin");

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
  const canaryInFlightRef = useRef<boolean>(false);

  const selectedProject =
    projects.find((p) => p.id === selectedProjectId) || null;

  const loadRightPanelCanaries = useCallback(async (projId: string) => {
    if (!projId) {
      setCanaries([]);
      return;
    }
    if (canaryInFlightRef.current) return;
    canaryInFlightRef.current = true;
    try {
      const list = await fetchProjectCanaries(projId, 100);
      canaryCacheRef.current[projId] = list;
      if (activeProjRef.current === projId) {
        setCanaries(list);
      }
    } catch {
      // Ignore transient errors
    } finally {
      canaryInFlightRef.current = false;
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
      4000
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
      href: "/portal",
      label: "Command Center",
      icon: LayoutGrid,
      active: pathname === "/portal" && currentTab === "overview",
    },
    {
      href: "/portal?tab=logs",
      label: "Nhật ký & Bẫy",
      icon: ShieldAlert,
      active: pathname === "/portal" && currentTab === "logs",
    },
    {
      href: "/portal?tab=canaries",
      label: "Mồi nhử Canary",
      icon: Radar,
      active: pathname === "/portal" && currentTab === "canaries",
    },
    {
      href: "/portal?tab=banned",
      label: "Thiết bị bị khóa",
      icon: Lock,
      active: pathname === "/portal" && currentTab === "banned",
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
      <div className="min-h-screen bg-[#F4F8FD] flex items-center justify-center p-6">
        <div className="rounded-2xl bg-white border border-blue-100 px-8 py-6 shadow-[0_6px_24px_rgba(21,101,192,0.08)] text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1565C0] to-[#29B6F6] text-white flex items-center justify-center mx-auto font-bold text-xs shadow-md">
            WG
          </div>
          <div className="text-sm font-bold text-[#0F172A]">
            Đang kiểm tra phiên đăng nhập...
          </div>
          <div className="text-xs text-[#64748B]">
            Vui lòng đăng nhập tài khoản trước khi sử dụng WIT-Gate.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Sidebar (Editorial Tech Clean White) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen w-64 bg-[#FFFFFF] border-r border-slate-200 flex-col justify-between py-5 shrink-0 z-30">
        <div className="space-y-6">
          {/* Brand Logo */}
          <Link
            href="/"
            className="px-5 flex items-center gap-3 group"
          >
            <img
              src="/wit-gate-logo.png"
              alt="WIT-Gate Logo"
              className="w-10 h-10 object-contain shrink-0 drop-shadow-sm group-hover:scale-105 transition-transform"
            />
            <div>
              <div className="text-base font-extrabold text-[#0F172A] tracking-tight leading-none">
                WIT-Gate
              </div>
              <div className="text-[11px] font-medium text-[#64748B] mt-1">
                AI Defense Portal
              </div>
            </div>
          </Link>

          {/* Navigation Menu */}
          <nav className="px-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  scroll={false}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                    item.active
                      ? "bg-sky-50 text-[#2563EB] font-semibold border-l-4 border-[#2563EB] shadow-[0_2px_10px_rgba(37,99,235,0.08)]"
                      : "text-[#475569] hover:bg-[#F4F8FD] hover:text-[#2563EB] font-medium border-l-4 border-transparent"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      item.active ? "text-[#2563EB]" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={handleCopyEndpoint}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs text-[#475569] hover:bg-[#F4F8FD] hover:text-[#2563EB] font-medium border-l-4 border-transparent transition-all text-left"
            >
              {copiedEndpoint ? (
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <Terminal className="h-4 w-4 text-slate-400 shrink-0" />
              )}
              <span className="truncate">
                {copiedEndpoint ? "Đã chép Endpoint!" : "Sao chép Endpoint API"}
              </span>
            </button>
          </nav>
        </div>

        {/* Bottom Status, Landing Page & Super Admin Shortcut */}
        <div className="px-4 space-y-2.5">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0F172A] transition"
          >
            <Globe className="h-4 w-4 text-[#2563EB] shrink-0" />
            <span>Trang chủ (/)</span>
          </Link>
          <Link
            href="/admin"
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-blue-50 border border-slate-200 text-xs font-semibold text-[#2563EB] transition"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Trang Super Admin</span>
          </Link>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            Hệ thống bảo vệ đang bật
          </div>
        </div>
      </aside>

      {/* Main Content + Right Canary Panel */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Topbar (Translucent White) */}
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              title="Quay lại Trang chủ"
              className="lg:hidden w-9 h-9 flex items-center justify-center shrink-0"
            >
              <img
                src="/wit-gate-logo.png"
                alt="WIT-Gate Logo"
                className="w-9 h-9 object-contain"
              />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-sm sm:text-base font-bold text-[#0F172A] tracking-tight truncate">
                  Chào mừng trở lại, {currentUser?.full_name || "Team WIT"}!
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                  </span>
                  Trực tuyến
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyEndpoint}
                title="Bấm để sao chép Endpoint"
                className="mt-0.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-sky-50 hover:bg-blue-100/70 border border-blue-100 text-[11px] font-mono text-[#1565C0] font-semibold transition"
              >
                <Terminal className="h-3 w-3" />
                {copiedEndpoint ? "Đã sao chép Endpoint!" : "POST /v1/chat/completions"}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              aria-label="Chọn dự án"
              className="bg-[#F4F8FD] hover:bg-blue-50 text-[#0F172A] text-xs font-semibold rounded-xl px-3 py-2 border border-blue-100 focus:outline-none focus:ring-2 focus:ring-[#1565C0] cursor-pointer max-w-[170px] truncate"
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-[0_8px_20px_-4px_rgba(37,99,235,0.45)] transition shrink-0"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Thử nghiệm</span>
            </Link>

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={
                soundEnabled ? "Tắt âm thanh cảnh báo" : "Bật âm thanh cảnh báo"
              }
              className="w-10 h-10 rounded-xl bg-white border border-blue-100 flex items-center justify-center shadow-[0_6px_24px_rgba(21,101,192,0.07)] hover:border-blue-300 transition"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#1565C0]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#64748B]" />
              )}
            </button>

            <NotificationCenter />

            {currentUser && (
              <div className="flex items-center gap-1.5">
                {currentUser.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.full_name || currentUser.email}
                    title={`${currentUser.full_name || ""} (${currentUser.email})`}
                    className="w-10 h-10 rounded-xl object-cover border border-blue-100 shadow-sm"
                  />
                ) : (
                  <div
                    className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1565C0] to-[#29B6F6] text-white font-bold text-xs flex items-center justify-center shadow-sm"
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
                  className="w-10 h-10 rounded-xl bg-white border border-blue-100 flex items-center justify-center shadow-[0_6px_24px_rgba(21,101,192,0.07)] hover:text-rose-600 hover:border-rose-200 transition text-[#64748B]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Body Grid: Main Canvas (9 cols) + Right Canary Panel (3 cols) */}
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 min-w-0">
          <main className="xl:col-span-9 p-4 sm:p-6 lg:p-7 min-w-0">
            {children}
          </main>

          {/* Right Panel: Canary Forensics */}
          <aside className="xl:col-span-3 bg-[#F4F8FD] border-t xl:border-t-0 xl:border-l border-slate-200 p-5 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Truy vết Canary
                  </h2>
                  <p className="text-[11px] text-[#64748B] tabular-nums truncate max-w-[170px]">
                    {selectedProject ? `${selectedProject.name} • ` : ""}
                    {triggeredCount} cắn câu / {projectCanaries.length} mồi
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Link
                    href="/map"
                    title="Mở bản đồ quét vị trí tổng hợp"
                    className="w-9 h-9 rounded-xl bg-white border border-blue-100 text-rose-600 flex items-center justify-center shadow-sm hover:border-blue-300 transition"
                  >
                    <MapPin className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCanarySearchOpen((v) => !v)}
                    title="Tìm kiếm mồi nhử / IP"
                    className="w-9 h-9 rounded-xl bg-white border border-blue-100 text-[#1565C0] flex items-center justify-center shadow-sm hover:border-blue-300 transition"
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
                  className="w-full bg-white border border-blue-100 rounded-xl px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#1565C0]"
                />
              )}

              <div className="space-y-2.5">
                {filteredCanaries.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-blue-100 p-4 text-center text-xs text-[#64748B]">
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
                        className="flex items-center gap-3 p-2.5 rounded-2xl bg-white hover:border-blue-300 transition-all border border-blue-100 shadow-[0_4px_14px_rgba(21,101,192,0.05)]"
                      >
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            c.is_triggered
                              ? "bg-rose-50 text-rose-600"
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
                          <div className="text-xs font-bold text-[#0F172A] font-mono truncate">
                            {c.is_triggered
                              ? c.triggered_ip || c.token_value
                              : c.token_value}
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate">
                            {c.is_triggered
                              ? `${loc || "Đã cắn câu"} • ${c.session_id || ""}`
                              : `Phiên: ${c.session_id || "—"}`}
                          </div>
                        </div>
                        {c.is_triggered && (
                          <span className="relative flex h-2.5 w-2.5 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                          </span>
                        )}
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

            {/* Bottom Corporate Tech Quick Action Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#1565C0] to-[#29B6F6] p-4 text-white shadow-[0_10px_24px_rgba(21,101,192,0.22)] space-y-3 relative overflow-hidden">
              <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-white/15" />
              <div className="flex items-start gap-3 relative">
                <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <MapPin className="h-4 w-4 text-white" />
                </div>
                <p className="text-xs font-semibold leading-relaxed">
                  Xem bản đồ quét vị trí tổng hợp của tất cả kẻ tấn công
                </p>
              </div>
              <div className="flex items-center justify-between pt-1 relative">
                <span className="text-[11px] text-white/85 font-medium">
                  Bản đồ Định vị
                </span>
                <Link
                  href="/map"
                  className="w-8 h-8 rounded-full bg-white text-[#1565C0] flex items-center justify-center shadow hover:scale-105 transition"
                  title="Mở Bản đồ Quét Vị trí"
                >
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-3 py-2 flex items-center justify-around">
        {navItems.slice(0, 6).map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              scroll={false}
              title={item.label}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                item.active
                  ? "bg-blue-50 text-[#1565C0]"
                  : "text-slate-500 hover:text-[#1565C0]"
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
        <div className="min-h-screen bg-[#F4F8FD] flex items-center justify-center text-[#1565C0] text-sm font-semibold">
          Đang tải WIT-Gate...
        </div>
      }
    >
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}

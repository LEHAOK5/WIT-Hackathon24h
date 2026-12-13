"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  CreditCard,
  FlaskConical,
  Globe,
  LayoutGrid,
  Lock,
  LogOut,
  MapPin,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NotificationCenter } from "@/components/NotificationCenter";
import { usePortal } from "@/components/PortalContext";
import { BrandWordmark } from "@/components/BrandWordmark";
import { DigitalTwinCanvas } from "@/components/twin/DigitalTwinCanvas";
import {
  LiveFeedEntry,
  useDigitalTwin,
} from "@/components/twin/DigitalTwinContext";
import { LiveSessionFeedHud } from "@/components/twin/LiveSessionFeedHud";
import { API_BASE_URL, fetchProjectLogs } from "@/lib/api";

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "overview";

  const isStandaloneRoute =
    pathname === "/" ||
    pathname === "/login" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super-admin");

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

  const {
    simState,
    syncExternalLogsToFeed,
    triggerChatSimulation,
  } = useDigitalTwin();
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const seenLogIdsRef = useRef<Set<string>>(new Set());
  const initialSyncedRef = useRef<string>("");

  useEffect(() => {
    if (isStandaloneRoute || !selectedProjectId || !currentUser) return;
    let cancelled = false;

    const pollLogs = async () => {
      try {
        const logs = await fetchProjectLogs(selectedProjectId, 8);
        if (cancelled || !logs.length) return;

        const mapped: LiveFeedEntry[] = logs.map((l) => {
          const isTrapped =
            Boolean(l.honeypot_response) || l.detection_source !== "none";
          const risk = Math.round(
            (l.confidence ?? (isTrapped ? 0.92 : 0.05)) * 100
          );
          const ts = new Date(l.created_at).getTime();
          return {
            id: l.id,
            sessionId: l.session_id,
            prompt: l.user_prompt || "(Không có nội dung)",
            time: new Date(ts).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
            timestampMs: Number.isNaN(ts) ? Date.now() : ts,
            riskScore: risk,
            kind: isTrapped ? "attack" : "safe",
            label: isTrapped ? "BẪY MẬT" : "AN TOÀN",
          };
        });

        syncExternalLogsToFeed(mapped);

        const newest = mapped[0];
        if (initialSyncedRef.current !== selectedProjectId) {
          initialSyncedRef.current = selectedProjectId;
          mapped.forEach((m) => seenLogIdsRef.current.add(m.id));
          if (newest) {
            triggerChatSimulation(newest.kind, newest.riskScore);
          }
          return;
        }

        if (newest && !seenLogIdsRef.current.has(newest.id)) {
          seenLogIdsRef.current.add(newest.id);
          triggerChatSimulation(newest.kind, newest.riskScore);
        }
      } catch {
        // Ignore transient polling errors
      }
    };

    pollLogs();
    const timer = setInterval(pollLogs, 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [
    isStandaloneRoute,
    selectedProjectId,
    currentUser,
    syncExternalLogsToFeed,
    triggerChatSimulation,
  ]);

  useEffect(() => {
    if (isStandaloneRoute) return;
    if (!loadingAuth && !currentUser) {
      router.replace("/login");
    }
  }, [isStandaloneRoute, loadingAuth, currentUser, router]);

  const handleCopyEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(`${API_BASE_URL}/v1/chat/completions`);
      setCopiedEndpoint(true);
      setTimeout(() => setCopiedEndpoint(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (isStandaloneRoute) {
    return <>{children}</>;
  }

  if (loadingAuth || !currentUser) {
    return (
      <div className="min-h-screen bg-[#EBF1FA] flex items-center justify-center p-6">
        <div className="rounded-2xl bg-white/90 backdrop-blur-xl border border-white px-8 py-6 shadow-xl text-center space-y-2.5">
          <img
            src="/wit-gate-logo.png"
            alt="WIT-Gate Logo"
            className="w-12 h-12 object-contain mx-auto"
          />
          <div className="text-sm font-bold text-[#0F172A]">
            Đang kiểm tra phiên đăng nhập...
          </div>
          <div className="text-xs text-[#64748B]">
            Vui lòng đăng nhập Google trước khi vào WIT-Gate Digital Twin.
          </div>
        </div>
      </div>
    );
  }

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

  const isCommandCenterOverview =
    pathname === "/portal" && currentTab === "overview";
  const isPlayground = pathname.startsWith("/playground");

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#E6EEF9] text-[#0F172A]">
      {/* 1. Full-Screen 3D Isometric Digital Twin Canvas */}
      <div className="absolute inset-0 z-0">
        <DigitalTwinCanvas />
      </div>

      {/* 2. Floating Glassmorphism Top Header */}
      <header className="relative z-30 mx-3 sm:mx-5 mt-3 rounded-2xl bg-white/82 backdrop-blur-xl border border-white/80 shadow-[0_8px_30px_rgba(15,23,42,0.08)] px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/wit-gate-logo.png"
              alt="WIT-Gate Logo"
              className="w-9 h-9 object-contain"
            />
            <BrandWordmark subtitle="AI PORTAL" size="sm" />
          </Link>

          <div className="hidden md:block h-7 w-px bg-slate-200/80 mx-1" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#0F172A] truncate">
                Chào mừng trở lại, {currentUser.full_name || "Team WIT"}!
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Trực tuyến
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyEndpoint}
              title="Bấm để sao chép Endpoint"
              className="mt-0.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-50/90 hover:bg-blue-100/80 border border-blue-200/60 text-[10px] font-mono text-[#2563EB] font-semibold transition"
            >
              <Terminal className="h-3 w-3" />
              {copiedEndpoint
                ? "Đã sao chép Endpoint!"
                : "POST /v1/chat/completions"}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            aria-label="Chọn dự án"
            className="bg-white/90 hover:bg-white text-[#0F172A] text-xs font-semibold rounded-xl px-3 py-2 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB] cursor-pointer max-w-[165px] truncate"
          >
            {projects.length === 0 && <option value="">Chưa có dự án</option>}
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <Link
            href="/playground"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-[0_6px_18px_rgba(37,99,235,0.35)] transition"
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
            className="w-9 h-9 rounded-xl bg-white/90 border border-slate-200 flex items-center justify-center hover:border-blue-300 transition"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#2563EB]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#64748B]" />
            )}
          </button>

          <NotificationCenter />

          <div className="flex items-center gap-1.5">
            {currentUser.avatar_url ? (
              <img
                src={currentUser.avatar_url}
                alt={currentUser.full_name || currentUser.email}
                className="w-9 h-9 rounded-xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white font-bold text-xs flex items-center justify-center">
                {(currentUser.full_name || currentUser.email)
                  .slice(0, 1)
                  .toUpperCase()}
              </div>
            )}
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
              title="Đăng xuất"
              className="w-9 h-9 rounded-xl bg-white/90 border border-slate-200 flex items-center justify-center hover:text-rose-600 hover:border-rose-200 transition text-[#64748B]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* 3. Main Workspace Area: Left Floating Dock + Active HUD/Drawer */}
      <div className="relative z-20 h-[calc(100vh-84px)] p-3 sm:p-5 flex gap-4 pointer-events-none">
        {/* Left Floating Vertical Dock (8 Modules) */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col justify-between rounded-2xl bg-white/82 backdrop-blur-xl border border-white/85 shadow-[0_12px_36px_rgba(15,23,42,0.1)] p-3 pointer-events-auto">
          <nav className="space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  scroll={false}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs transition-all ${
                    item.active
                      ? "bg-[#2563EB] text-white font-bold shadow-[0_6px_16px_rgba(37,99,235,0.3)]"
                      : "text-[#334155] hover:bg-blue-50/80 hover:text-[#2563EB] font-semibold"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={handleCopyEndpoint}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-[#334155] hover:bg-blue-50/80 hover:text-[#2563EB] font-semibold transition-all text-left"
            >
              {copiedEndpoint ? (
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <Terminal className="h-4 w-4 shrink-0" />
              )}
              <span className="truncate">
                {copiedEndpoint ? "Đã chép Endpoint!" : "Sao chép Endpoint API"}
              </span>
            </button>
          </nav>

          {/* Dock Footer */}
          <div className="pt-3 border-t border-slate-200/70 space-y-1.5">
            <Link
              href="/"
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/80 hover:bg-white border border-slate-200/80 text-xs font-semibold text-[#0F172A] transition"
            >
              <Globe className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>Trang chủ (/)</span>
            </Link>
            <Link
              href="/super-admin"
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/80 hover:bg-blue-50 border border-slate-200/80 text-xs font-semibold text-[#2563EB] transition"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Trang Super Admin</span>
            </Link>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50/90 border border-emerald-200 text-[11px] font-bold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Hệ thống bảo vệ đang bật
            </div>
          </div>
        </aside>

        {/* Right Content Area */}
        <main className="flex-1 min-w-0 h-full relative flex flex-col gap-2.5">
          {(isCommandCenterOverview || isPlayground) && (
            <div className="hidden md:flex justify-center shrink-0 pointer-events-none">
              <div className="px-4 py-1.5 rounded-full bg-white/88 backdrop-blur-md border border-white/95 shadow-sm text-[11px] font-bold text-[#0F172A] flex items-center gap-2">
                <span>{simState.statusBanner}</span>
              </div>
            </div>
          )}

          <div className="flex-1 min-h-0 relative">
            {isCommandCenterOverview ? (
              /* Command Center: Floating HUD overlays directly over 3D scene */
              <div className="w-full h-full">{children}</div>
            ) : isPlayground ? (
              /* Playground: 60% left 3D stage + corner Live Feed | 40% right sliding glass panel */
              <div className="w-full h-full flex items-end justify-between gap-4">
                <div className="hidden lg:block pb-1">
                  <LiveSessionFeedHud compact />
                </div>
                <div className="pointer-events-auto w-full lg:w-[42%] xl:w-[40%] h-full overflow-y-auto rounded-2xl bg-white/88 backdrop-blur-xl border border-white/90 shadow-[0_20px_50px_rgba(15,23,42,0.14)] p-4 sm:p-5">
                  {children}
                </div>
              </div>
            ) : (
              /* Other Modules (Logs, Canaries, Banned, Map, Projects): Glassmorphism floating panel */
              <div className="pointer-events-auto w-full h-full overflow-y-auto rounded-2xl bg-white/88 backdrop-blur-xl border border-white/90 shadow-[0_20px_50px_rgba(15,23,42,0.14)] p-4 sm:p-6">
                {children}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Dock */}
      <nav className="lg:hidden fixed bottom-2 left-3 right-3 z-40 rounded-2xl bg-white/90 backdrop-blur-xl border border-white shadow-lg px-2 py-1.5 flex items-center justify-around">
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
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:text-[#2563EB]"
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
        <div className="min-h-screen bg-[#EBF1FA] flex items-center justify-center text-[#2563EB] text-sm font-semibold">
          Đang tải WIT-Gate Digital Twin...
        </div>
      }
    >
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}

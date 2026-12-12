"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  Globe,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Siren,
  X,
} from "lucide-react";
import {
  fetchProjectCanaries,
  fetchProjectLogs,
  resetSession,
} from "@/lib/api";
import { AttackLog, CanaryToken } from "@/lib/types";
import { usePortal } from "@/components/PortalContext";

const ATTACK_TYPE_LABELS: Record<string, string> = {
  NONE: "Người dùng chính đáng",
  none: "Người dùng chính đáng",
  prompt_injection: "Tiêm lệnh",
  PROMPT_INJECTION: "Tiêm lệnh",
  jailbreak: "Vượt rào",
  JAILBREAK: "Vượt rào",
  system_prompt_leak: "Dò System Prompt",
  admin_impersonation: "Giả danh Admin",
  data_exfiltration: "Đánh cắp dữ liệu",
  DATA_EXFILTRATION: "Đánh cắp dữ liệu",
  sticky_trap: "Khóa trong bẫy",
  STICKY_TRAPPED: "Khóa trong bẫy",
};

function ShieldHeroIllustration() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 drop-shadow-sm"
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="54" fill="rgba(255,255,255,0.16)" />
      <path
        d="M60 18L92 31V58C92 78.5 78.2 96.8 60 103C41.8 96.8 28 78.5 28 58V31L60 18Z"
        fill="#FFFFFF"
      />
      <path
        d="M60 27L83 36.5V57.5C83 73.2 72.8 87.3 60 92.4V27Z"
        fill="#E6F4F4"
      />
      <path
        d="M49 59L56.5 66.5L73 50"
        stroke="#137679"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function SemicircleGauge({ percentage }: { percentage: number }) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = 56;
  const circumference = Math.PI * radius; // semicircle arc length
  const dashOffset = circumference - (clamped / 100) * circumference;
  const needleAngle = -90 + (clamped / 100) * 180;

  return (
    <svg viewBox="0 0 140 84" className="w-36 h-24 shrink-0" aria-hidden="true">
      {/* Track arc */}
      <path
        d="M 14 72 A 56 56 0 0 1 126 72"
        fill="none"
        stroke="#F6D1BC"
        strokeWidth="14"
        strokeLinecap="round"
      />
      {/* Value arc */}
      <path
        d="M 14 72 A 56 56 0 0 1 126 72"
        fill="none"
        stroke="#F58634"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />
      {/* Needle */}
      <g
        transform={`translate(70, 72) rotate(${needleAngle})`}
        style={{ transition: "transform 0.6s ease" }}
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="-44"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="0" cy="0" r="6" fill="#FFFFFF" />
        <circle cx="0" cy="0" r="3" fill="#F58634" />
      </g>
    </svg>
  );
}

function RadarMiniMap({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 260 130"
      className="w-full h-32 text-slate-300"
      aria-hidden="true"
    >
      {/* Subtle dotted world silhouette */}
      {[
        [45, 38], [58, 34], [72, 42], [62, 54], [80, 68], [88, 86],
        [124, 30], [136, 36], [148, 32], [132, 48], [144, 56], [138, 72],
        [176, 34], [192, 40], [206, 46], [188, 56], [200, 64], [214, 78],
        [164, 50], [174, 64], [182, 76], [220, 92],
      ].map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="2.5" fill="currentColor" opacity="0.65" />
      ))}

      {/* Concentric radar rings */}
      <circle
        cx="188"
        cy="62"
        r="22"
        fill="none"
        stroke="#F58634"
        strokeOpacity={active ? "0.45" : "0.2"}
        strokeDasharray="3 3"
      />
      <circle
        cx="188"
        cy="62"
        r="38"
        fill="none"
        stroke="#1B8083"
        strokeOpacity="0.2"
      />
      {/* Glowing Canary Marker */}
      <circle
        cx="188"
        cy="62"
        r={active ? "8" : "5"}
        fill="#F58634"
        fillOpacity={active ? "0.35" : "0.2"}
        className={active ? "animate-ping" : ""}
      />
      <circle cx="188" cy="62" r="4.5" fill="#F58634" />
    </svg>
  );
}

function CommandCenterInner() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const {
    projects,
    selectedProjectId,
    loadingProjects,
    projectsError,
  } = usePortal();

  const [logs, setLogs] = useState<AttackLog[]>([]);
  const [canaries, setCanaries] = useState<CanaryToken[]>([]);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [resettingSession, setResettingSession] = useState<string | null>(null);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  // Logs filter & search + Session Modal
  const [searchQuery, setSearchQuery] = useState("");
  const [logFilter, setLogFilter] = useState<"all" | "honeypot" | "safe">(
    "all"
  );
  const [selectedSessionLog, setSelectedSessionLog] =
    useState<AttackLog | null>(null);

  const loadTelemetry = useCallback(async (projectId: string) => {
    if (!projectId) return;
    try {
      const [logsData, canariesData] = await Promise.all([
        fetchProjectLogs(projectId),
        fetchProjectCanaries(projectId),
      ]);
      setLogs(logsData);
      setCanaries(canariesData);
      setLastSyncedAt(new Date().toLocaleTimeString("vi-VN"));
      setTelemetryError(null);
    } catch (err) {
      setTelemetryError(
        err instanceof Error ? err.message : "Không thể tải dữ liệu giám sát"
      );
    }
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    loadTelemetry(selectedProjectId);
    const interval = setInterval(() => {
      loadTelemetry(selectedProjectId);
    }, 2000);
    return () => clearInterval(interval);
  }, [selectedProjectId, loadTelemetry]);

  const handleResetSession = async (sessionId: string) => {
    if (!selectedProjectId) return;
    setResettingSession(sessionId);
    setResetFeedback(null);
    try {
      await resetSession(selectedProjectId, sessionId);
      setResetFeedback(
        `Đã mở khóa phiên "${sessionId}" — chuyển về Người dùng chính đáng.`
      );
      if (selectedSessionLog?.session_id === sessionId) {
        setSelectedSessionLog(null);
      }
      await loadTelemetry(selectedProjectId);
    } catch (err) {
      setTelemetryError(
        err instanceof Error ? err.message : "Mở khóa phiên thất bại"
      );
    } finally {
      setResettingSession(null);
    }
  };

  const stats = useMemo(() => {
    const totalEvents = logs.length;
    const trappedLogs = logs.filter(
      (l) => Boolean(l.honeypot_response) || l.detection_source !== "none"
    );
    const uniqueTrappedSessions = new Set(trappedLogs.map((l) => l.session_id))
      .size;
    const triggeredCanaries = canaries.filter((c) => c.is_triggered).length;
    const blockRate =
      totalEvents > 0
        ? Math.round((trappedLogs.length / totalEvents) * 100)
        : 0;
    return {
      totalEvents,
      uniqueTrappedSessions,
      triggeredCanaries,
      blockRate,
    };
  }, [logs, canaries]);

  // 6 pill bars for traffic chart
  const pillBars = useMemo(() => {
    const buckets: Array<{
      label: string;
      total: number;
      isHoneypot: boolean;
    }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const slot = new Date(now.getTime() - i * 3600 * 1000);
      const hourLabel = `${slot.getHours().toString().padStart(2, "0")}h`;
      const matching = logs.filter((l) => {
        const d = new Date(l.created_at);
        return (
          d.getHours() === slot.getHours() &&
          d.getDate() === slot.getDate()
        );
      });
      const honeypotHits = matching.filter(
        (l) => Boolean(l.honeypot_response) || l.detection_source !== "none"
      ).length;
      buckets.push({
        label: hourLabel,
        total: matching.length,
        isHoneypot: honeypotHits > matching.length / 2 && honeypotHits > 0,
      });
    }
    const maxCount = Math.max(1, ...buckets.map((b) => b.total));
    return buckets.map((b) => ({
      ...b,
      pct: b.total > 0 ? Math.max(18, Math.round((b.total / maxCount) * 100)) : 12,
    }));
  }, [logs]);

  const recentFour = useMemo(() => logs.slice(0, 4), [logs]);

  const latestTriggeredCanary = useMemo(
    () => canaries.find((c) => c.is_triggered) || canaries[0] || null,
    [canaries]
  );

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const isHoneypot =
        Boolean(log.honeypot_response) || log.detection_source !== "none";
      if (logFilter === "honeypot" && !isHoneypot) return false;
      if (logFilter === "safe" && isHoneypot) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        log.session_id.toLowerCase().includes(q) ||
        log.user_prompt.toLowerCase().includes(q) ||
        log.attack_type.toLowerCase().includes(q)
      );
    });
  }, [logs, logFilter, searchQuery]);

  const combinedError = projectsError || telemetryError;

  if (!loadingProjects && projects.length === 0) {
    return (
      <div className="rounded-[26px] bg-[#F6F8FA] p-10 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#E6F4F4] text-[#1B8083] flex items-center justify-center mx-auto">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-[#1E293B]">
            Chưa có Dự án AI nào được bảo vệ
          </h2>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            Tạo dự án đầu tiên để nhận khóa <code className="font-mono text-[#1B8083]">wit-live-...</code> và bắt đầu giám sát hội thoại AI theo thời gian thực.
          </p>
        </div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#105E62] hover:bg-[#1B8083] text-white font-semibold text-sm transition"
        >
          Tạo Dự án ngay
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {combinedError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 flex items-center justify-between">
          <span>Lỗi kết nối: {combinedError}</span>
          <Link href="/projects" className="font-semibold underline">
            Kiểm tra Dự án
          </Link>
        </div>
      )}

      {resetFeedback && (
        <div className="rounded-2xl bg-[#E6F4F4] border border-[#1B8083]/30 px-4 py-3 text-sm text-[#105E62] font-medium">
          {resetFeedback}
        </div>
      )}

      {/* TAB 1: TỔNG QUAN (BENTO DASHBOARD) */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          {/* Row 1: Hero Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Hero Teal Gradient Card */}
            <div className="lg:col-span-7 hero-teal-gradient rounded-[26px] p-6 sm:p-7 pb-10 text-white relative flex flex-col justify-between shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-white/90">
                    <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                    Tổng lượt hỏi AI hôm nay
                  </div>
                  <div className="text-5xl sm:text-6xl font-bold tracking-tight mt-2 tabular-nums">
                    {stats.totalEvents}
                  </div>
                </div>
                <ShieldHeroIllustration />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <AlertTriangle className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <div className="text-[11px] text-white/80">Phiên bị bẫy</div>
                    <div className="text-base font-bold tabular-nums">
                      {stats.uniqueTrappedSessions} phiên
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <Siren className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <div className="text-[11px] text-white/80">
                      Mồi nhử cắn câu
                    </div>
                    <div className="text-base font-bold tabular-nums">
                      {stats.triggeredCanaries} / {canaries.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Overflowing Bottom-Right CTA */}
              <Link
                href="/?tab=logs"
                className="absolute -bottom-4 right-6 inline-flex items-center gap-1.5 bg-[#105E62] hover:bg-[#0d4d50] text-white text-xs font-bold tracking-wider uppercase px-5 py-3 rounded-2xl shadow-lg transition"
              >
                XEM NHẬT KÝ CHI TIẾT
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Right Peach Card */}
            <div className="lg:col-span-5 bg-[#FCEAE0] rounded-[26px] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#1E293B]">
                    Tỷ lệ chuyển hướng bẫy
                  </div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-5xl font-bold text-[#1E293B] tabular-nums">
                      {stats.blockRate}%
                    </span>
                    <span className="text-xs font-bold text-[#F58634] bg-white/70 px-2 py-0.5 rounded-full">
                      2 tầng
                    </span>
                  </div>
                </div>
                <SemicircleGauge percentage={stats.blockRate} />
              </div>

              {/* White Callout with Orange Play Button */}
              <div className="bg-white rounded-2xl p-3 flex items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#F6F8FA] text-[#1B8083] flex items-center justify-center shrink-0">
                    <Send className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-medium text-[#1E293B] leading-snug">
                    Thử mô phỏng tấn công &amp; kiểm tra bẫy ngay
                  </span>
                </div>
                <Link
                  href="/playground"
                  className="w-10 h-10 rounded-full bg-[#F58634] hover:bg-[#e07322] text-white flex items-center justify-center shrink-0 shadow-md transition"
                  title="Mở Phòng Thử Nghiệm"
                >
                  <Play className="h-4 w-4 fill-white ml-0.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Row 2: 3 Bento Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Card 1: Pill-shaped Bar Chart */}
            <div className="lg:col-span-4 bg-[#F6F8FA] rounded-[24px] p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E6F4F4] text-[#1B8083] flex items-center justify-center">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs text-[#64748B]">Lưu lượng theo giờ</div>
                    <div className="text-lg font-bold text-[#1E293B] tabular-nums">
                      {stats.totalEvents} lượt
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 bg-white text-[#1E293B] text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm tabular-nums">
                  <RefreshCw className="h-3 w-3 text-[#1B8083] animate-spin" />
                  2s{lastSyncedAt ? ` • ${lastSyncedAt}` : ""}
                </span>
              </div>

              {/* 6 Pill Bars (no gridlines, no Y-axis) */}
              <div className="mt-6 flex items-end justify-between gap-3 h-36 px-2">
                {pillBars.map((bar) => (
                  <div
                    key={bar.label}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <div className="w-4 sm:w-5 flex-1 bg-slate-200/80 rounded-full p-0.5 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-full transition-all duration-500 ${
                          bar.isHoneypot ? "bg-[#F58634]" : "bg-[#1B8083]"
                        }`}
                        style={{ height: `${bar.pct}%` }}
                        title={`${bar.label}: ${bar.total} lượt`}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 2: Recent 4 Sessions (borderless list) */}
            <div className="lg:col-span-4 bg-[#F6F8FA] rounded-[24px] p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-[#1E293B]">
                    Phiên Gần Đây
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Bấm vào phiên để xem &amp; mở khóa
                  </p>
                </div>
                <Link
                  href="/?tab=logs"
                  className="text-xs font-semibold text-[#1B8083] hover:text-[#105E62]"
                >
                  Tất cả ›
                </Link>
              </div>

              <div className="space-y-3">
                {recentFour.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#64748B]">
                    Chưa có phiên hội thoại nào.
                  </div>
                ) : (
                  recentFour.map((log) => {
                    const isHoneypot =
                      Boolean(log.honeypot_response) ||
                      log.detection_source !== "none";
                    const score = Math.round((log.confidence ?? 0.95) * 100);
                    const label =
                      ATTACK_TYPE_LABELS[log.attack_type] || log.attack_type;
                    return (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => setSelectedSessionLog(log)}
                        className="w-full flex items-center justify-between gap-3 p-2 -mx-2 rounded-2xl hover:bg-white transition text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              isHoneypot
                                ? "bg-[#FCEAE0] text-[#F58634]"
                                : "bg-[#E6F4F4] text-[#1B8083]"
                            }`}
                          >
                            {isHoneypot ? (
                              <ShieldAlert className="h-4 w-4" />
                            ) : (
                              <ShieldCheck className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#1E293B] font-mono truncate">
                              {log.session_id}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isHoneypot ? "bg-[#F58634]" : "bg-[#1B8083]"
                                }`}
                              />
                              <span className="truncate">{label}</span>
                            </div>
                          </div>
                        </div>

                        <div
                          className={`w-10 h-9 rounded-xl flex items-center justify-center text-xs font-bold font-mono tabular-nums shrink-0 ${
                            isHoneypot
                              ? "bg-[#FCEAE0] text-[#F58634]"
                              : "bg-[#E6F4F4] text-[#1B8083]"
                          }`}
                        >
                          {score}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Card 3: Canary Radar + Floating White Tooltip */}
            <div className="lg:col-span-4 bg-[#F6F8FA] rounded-[24px] p-6 flex flex-col justify-between relative">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#1E293B]">
                    Truy vết Mồi nhử (Canary)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Định vị IP &amp; thiết bị kẻ tấn công
                  </p>
                </div>
                <Link
                  href="/?tab=canaries"
                  className="w-9 h-9 rounded-full bg-white hover:bg-[#E6F4F4] text-[#1E293B] flex items-center justify-center shadow-sm transition"
                  title="Xem toàn bộ Canary Tokens"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="my-2">
                <RadarMiniMap active={stats.triggeredCanaries > 0} />
              </div>

              {/* Floating White Tooltip Card */}
              <div className="bg-white rounded-2xl p-3.5 shadow-md flex items-center justify-between gap-3">
                {latestTriggeredCanary && latestTriggeredCanary.is_triggered ? (
                  <>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#1E293B] truncate flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5 text-[#F58634] shrink-0" />
                        {[
                          latestTriggeredCanary.geo_info?.city,
                          latestTriggeredCanary.geo_info?.country,
                        ]
                          .filter(Boolean)
                          .join(", ") || "Đã ghi nhận truy cập"}
                      </div>
                      <div className="text-[11px] font-mono text-[#64748B] truncate mt-0.5">
                        IP: {latestTriggeredCanary.triggered_ip || "—"}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold tabular-nums shrink-0">
                      {latestTriggeredCanary.triggered_count} hit
                    </span>
                  </>
                ) : (
                  <>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1E293B]">
                        Chưa có mồi nhử nào nổ
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        Đang theo dõi {canaries.length} token đã phát hành
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#E6F4F4] text-[#1B8083] text-[11px] font-semibold shrink-0">
                      Sẵn sàng
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: NHẬT KÝ ĐẦY ĐỦ */}
      {activeTab === "logs" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#1E293B]">
                Nhật ký Hội thoại &amp; Phát hiện Tấn công
              </h1>
              <p className="text-xs text-[#64748B] mt-0.5">
                Tự động cập nhật mỗi 2 giây • Bấm &ldquo;Mở khóa phiên&rdquo; để giải phóng phiên bị giam trên Redis
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#64748B] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã phiên, nội dung..."
                  className="bg-[#F6F8FA] rounded-full pl-9 pr-4 py-2 text-xs text-[#1E293B] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#1B8083]"
                />
              </div>

              <div className="inline-flex bg-[#F6F8FA] rounded-full p-1 text-xs">
                {(
                  [
                    ["all", "Tất cả"],
                    ["honeypot", "Honeypot"],
                    ["safe", "Người dùng chính đáng"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLogFilter(key)}
                    className={`px-3 py-1 rounded-full font-semibold transition ${
                      logFilter === key
                        ? "bg-white text-[#1E293B] shadow-sm"
                        : "text-[#64748B] hover:text-[#1E293B]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredLogs.length === 0 ? (
              <div className="rounded-2xl bg-[#F6F8FA] p-10 text-center text-sm text-[#64748B]">
                Không có bản ghi nào phù hợp.
              </div>
            ) : (
              filteredLogs.map((log) => {
                const isHoneypot =
                  Boolean(log.honeypot_response) ||
                  log.detection_source !== "none";
                const score = Math.round((log.confidence ?? 0.95) * 100);
                const attackLabel =
                  ATTACK_TYPE_LABELS[log.attack_type] || log.attack_type;

                return (
                  <div
                    key={log.id}
                    className="bg-[#F6F8FA] hover:bg-[#EDF2F5] rounded-2xl p-4 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isHoneypot
                            ? "bg-[#FCEAE0] text-[#F58634]"
                            : "bg-[#E6F4F4] text-[#1B8083]"
                        }`}
                      >
                        {isHoneypot ? (
                          <ShieldAlert className="h-5 w-5" />
                        ) : (
                          <ShieldCheck className="h-5 w-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#1E293B]">
                            {log.session_id}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              isHoneypot
                                ? "bg-[#FCEAE0] text-[#F58634]"
                                : "bg-[#E6F4F4] text-[#1B8083]"
                            }`}
                          >
                            {isHoneypot
                              ? `Honeypot • ${attackLabel}`
                              : "Người dùng chính đáng"}
                          </span>
                          <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                            {new Date(log.created_at).toLocaleTimeString("vi-VN")}
                          </span>
                        </div>
                        <p className="text-sm text-[#1E293B] mt-1 break-words">
                          {log.user_prompt}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`w-12 h-9 rounded-xl flex items-center justify-center text-xs font-bold font-mono tabular-nums ${
                          isHoneypot
                            ? "bg-[#FCEAE0] text-[#F58634]"
                            : "bg-[#E6F4F4] text-[#1B8083]"
                        }`}
                      >
                        {score}
                      </span>

                      <button
                        type="button"
                        onClick={() => setSelectedSessionLog(log)}
                        className="px-3 py-2 rounded-full bg-white hover:bg-slate-100 text-xs font-semibold text-[#1E293B] shadow-sm transition"
                      >
                        Chi tiết
                      </button>

                      {isHoneypot && (
                        <button
                          type="button"
                          onClick={() => handleResetSession(log.session_id)}
                          disabled={resettingSession === log.session_id}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#105E62] hover:bg-[#1B8083] text-white text-xs font-semibold transition disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {resettingSession === log.session_id
                            ? "Đang mở..."
                            : "Mở khóa phiên"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DANH SÁCH MỒI NHỬ (CANARY TOKENS) */}
      {activeTab === "canaries" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-[#1E293B]">
                Danh sách Mồi nhử &amp; Truy vết (Canary Tokens)
              </h1>
              <p className="text-xs text-[#64748B] mt-0.5">
                Theo dõi các link báo cáo giả và API key nội bộ giả đã tung ra cho kẻ tấn công
              </p>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-[#FCEAE0] text-[#F58634] text-xs font-bold tabular-nums">
              {stats.triggeredCanaries} đã nổ / {canaries.length} mồi
            </span>
          </div>

          <div className="space-y-3">
            {canaries.length === 0 ? (
              <div className="rounded-2xl bg-[#F6F8FA] p-10 text-center text-sm text-[#64748B]">
                Chưa có mồi nhử nào được phát hành.
              </div>
            ) : (
              canaries.map((c) => {
                const geo = c.geo_info || {};
                const loc = [geo.city, geo.region, geo.country]
                  .filter(Boolean)
                  .join(", ");
                return (
                  <div
                    key={c.id}
                    className={`rounded-2xl p-4 transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      c.is_triggered
                        ? "bg-rose-50 border border-rose-200"
                        : "bg-[#F6F8FA]"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            c.is_triggered
                              ? "bg-rose-200 text-rose-800 animate-pulse"
                              : "bg-[#E6F4F4] text-[#1B8083]"
                          }`}
                        >
                          {c.is_triggered
                            ? `ĐÃ CẮN CÂU (${c.triggered_count}x)`
                            : "Đang chờ bẫy"}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#1E293B]">
                          {c.token_value}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          • {c.token_type === "canary_url" ? "Link CSV giả" : "API Key giả"}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] font-mono">
                        Phiên: {c.session_id || "—"}
                      </div>
                    </div>

                    {c.is_triggered && (
                      <div className="bg-white rounded-xl p-3 text-xs space-y-0.5 shadow-sm shrink-0">
                        <div className="font-mono font-bold text-rose-700">
                          IP thật: {c.triggered_ip || "—"}
                        </div>
                        <div className="text-[#1E293B]">
                          Vị trí: {loc || "—"} {geo.org ? `(${geo.org})` : ""}
                        </div>
                        <div className="text-[#64748B] max-w-xs truncate">
                          Thiết bị: {c.triggered_user_agent || "—"}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Session Detail Modal */}
      {selectedSessionLog && (
        <div className="fixed inset-0 z-50 bg-[#2E4455]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[26px] max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">
                  Chi tiết Phiên:{" "}
                  <span className="font-mono text-[#1B8083]">
                    {selectedSessionLog.session_id}
                  </span>
                </h3>
                <p className="text-xs text-[#64748B]">
                  {new Date(selectedSessionLog.created_at).toLocaleString("vi-VN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSessionLog(null)}
                className="w-8 h-8 rounded-full bg-[#F6F8FA] hover:bg-slate-200 flex items-center justify-center text-[#1E293B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="bg-[#F6F8FA] rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-[#64748B] mb-1">
                  Tin nhắn người dùng
                </div>
                <p className="text-sm text-[#1E293B] whitespace-pre-wrap">
                  {selectedSessionLog.user_prompt}
                </p>
              </div>

              {selectedSessionLog.honeypot_response && (
                <div className="bg-[#FCEAE0] rounded-2xl p-4">
                  <div className="text-[11px] font-bold uppercase text-[#F58634] mb-1">
                    Phản hồi của AI Đóng Thế (Honeypot)
                  </div>
                  <p className="text-sm text-[#1E293B] whitespace-pre-wrap max-h-52 overflow-y-auto">
                    {selectedSessionLog.honeypot_response}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedSessionLog(null)}
                className="px-4 py-2 rounded-full bg-[#F6F8FA] hover:bg-slate-200 text-xs font-semibold text-[#1E293B]"
              >
                Đóng
              </button>
              {(Boolean(selectedSessionLog.honeypot_response) ||
                selectedSessionLog.detection_source !== "none") && (
                <button
                  type="button"
                  onClick={() =>
                    handleResetSession(selectedSessionLog.session_id)
                  }
                  disabled={resettingSession === selectedSessionLog.session_id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#105E62] hover:bg-[#1B8083] text-white text-xs font-semibold transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Mở khóa phiên
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CommandCenterPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-[#64748B]">
          Đang tải Trung tâm Giám sát...
        </div>
      }
    >
      <CommandCenterInner />
    </Suspense>
  );
}

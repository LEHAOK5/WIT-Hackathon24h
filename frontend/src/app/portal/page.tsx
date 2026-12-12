"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Globe,
  Lock,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from "lucide-react";
import {
  clearAllBannedDevices,
  fetchBannedDevices,
  fetchProjectCanaries,
  fetchProjectLogs,
  fetchSessionTimeline,
  resetSession,
  unbanDeviceById,
} from "@/lib/api";
import {
  AttackLog,
  BannedDevice,
  CanaryToken,
  SessionTimelineEvent,
  SessionTimelineResponse,
} from "@/lib/types";

const DECOY_TYPE_BADGES: Record<string, { label: string; cls: string }> = {
  HONEY_FILE_CSV: { label: "HONEY_FILE_CSV", cls: "bg-[#2ECC71]/15 text-[#15803D]" },
  HONEY_FILE_JSON: { label: "HONEY_FILE_JSON", cls: "bg-[#29B6F6]/20 text-[#0F766E]" },
  HONEY_FILE_ENV: { label: "HONEY_FILE_ENV", cls: "bg-[#F59E0B]/20 text-[#B45309]" },
  HONEY_AWS_KEY: { label: "HONEY_AWS_KEY", cls: "bg-[#FF5A5F]/15 text-[#B91C1C]" },
  HONEY_API_KEY: { label: "HONEY_API_KEY", cls: "bg-[#1565C0]/15 text-[#1565C0]" },
  canary_url: { label: "CANARY_HTML", cls: "bg-[#FF5A5F]/15 text-[#B91C1C]" },
  honey_api_key: { label: "HONEY_API_KEY", cls: "bg-[#1565C0]/15 text-[#1565C0]" },
};
import { usePortal } from "@/components/PortalContext";
import { HeroBanner } from "@/components/HeroBanner";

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

function AreaWaveChart() {
  return (
    <svg viewBox="0 0 180 64" className="w-full h-14 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="areaIndigo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1565C0" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#29B6F6" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <path
        d="M0 54 C24 44, 38 18, 62 28 C84 37, 98 12, 122 22 C144 31, 158 8, 180 14 L180 64 L0 64 Z"
        fill="url(#areaIndigo)"
      />
      <path
        d="M0 54 C24 44, 38 18, 62 28 C84 37, 98 12, 122 22 C144 31, 158 8, 180 14"
        fill="none"
        stroke="#1565C0"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CyanLineChart() {
  return (
    <svg viewBox="0 0 180 64" className="w-full h-14 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="cyanGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#29B6F6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#29B6F6" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M8 44 L44 30 L80 38 L116 18 L152 24 L174 10 L174 60 L8 60 Z"
        fill="url(#cyanGlow)"
      />
      <path
        d="M8 44 L44 30 L80 38 L116 18 L152 24 L174 10"
        fill="none"
        stroke="#29B6F6"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[
        [8, 44],
        [44, 30],
        [80, 38],
        [116, 18],
        [152, 24],
        [174, 10],
      ].map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r="3.5"
          fill="#FFFFFF"
          stroke="#29B6F6"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}

function AlternatingBarChart() {
  const heights = [28, 44, 34, 52, 38, 48];
  return (
    <svg viewBox="0 0 180 64" className="w-full h-14" aria-hidden="true">
      {heights.map((h, i) => (
        <rect
          key={i}
          x={12 + i * 28}
          y={58 - h}
          width="14"
          height={h}
          rx="7"
          fill={i % 2 === 0 ? "#1565C0" : "#29B6F6"}
        />
      ))}
    </svg>
  );
}

function DonutRatioChart({ rate }: { rate: number }) {
  const clamped = Math.max(0, Math.min(100, rate));
  const r = 24;
  const circ = 2 * Math.PI * r;
  const trapLen = (clamped / 100) * circ;
  const safeLen = ((100 - clamped) / 100) * circ * 0.7;

  return (
    <div className="flex items-center justify-between gap-3">
      <svg viewBox="0 0 68 68" className="w-16 h-16 shrink-0" aria-hidden="true">
        <circle
          cx="34"
          cy="34"
          r={r}
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="9"
        />
        <circle
          cx="34"
          cy="34"
          r={r}
          fill="none"
          stroke="#29B6F6"
          strokeWidth="9"
          strokeDasharray={`${safeLen} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 34 34)"
        />
        <circle
          cx="34"
          cy="34"
          r={r}
          fill="none"
          stroke="#1565C0"
          strokeWidth="9"
          strokeDasharray={`${trapLen} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(${(safeLen / circ) * 360 - 90} 34 34)`}
        />
      </svg>

      <div className="space-y-1 text-[11px]">
        <div className="flex items-center gap-1.5 text-[#0F172A] font-bold tabular-nums">
          <span className="w-2 h-2 rounded-full bg-[#1565C0]" />
          Bẫy: {clamped}%
        </div>
        <div className="flex items-center gap-1.5 text-[#64748B] font-medium tabular-nums">
          <span className="w-2 h-2 rounded-full bg-[#29B6F6]" />
          Sạch: {100 - clamped}%
        </div>
      </div>
    </div>
  );
}

function CommandCenterInner() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    loadingProjects,
    projectsError,
  } = usePortal();

  const [logs, setLogs] = useState<AttackLog[]>([]);
  const [canaries, setCanaries] = useState<CanaryToken[]>([]);
  const [bannedDevices, setBannedDevices] = useState<BannedDevice[]>([]);
  const [unbanningDevice, setUnbanningDevice] = useState<string | null>(null);
  const [clearingAllBans, setClearingAllBans] = useState(false);
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [resettingSession, setResettingSession] = useState<string | null>(null);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [pageIdx, setPageIdx] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [logFilter, setLogFilter] = useState<"all" | "honeypot" | "safe">(
    "all"
  );
  const [selectedSessionId, setSelectedSessionId] =
    useState<string | null>(null);
  const [timelineData, setTimelineData] =
    useState<SessionTimelineResponse | null>(null);
  const [loadingTimeline, setLoadingTimeline] = useState(false);

  useEffect(() => {
    if (!selectedSessionId) {
      setTimelineData(null);
      return;
    }
    let cancelled = false;
    setLoadingTimeline(true);
    fetchSessionTimeline(selectedSessionId, selectedProjectId)
      .then((res) => {
        if (!cancelled) setTimelineData(res);
      })
      .catch(() => {
        if (!cancelled) setTimelineData(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingTimeline(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSessionId, selectedProjectId]);

  const telemetryCacheRef = useRef<
    Record<
      string,
      { logs: AttackLog[]; canaries: CanaryToken[]; bannedDevices: BannedDevice[] }
    >
  >({});
  const activeProjRef = useRef<string>(selectedProjectId);
  activeProjRef.current = selectedProjectId;
  const telemetryInFlightRef = useRef<boolean>(false);

  const loadTelemetry = useCallback(async (projectId: string, force = false) => {
    if (!projectId) return;
    if (!force && telemetryInFlightRef.current) return;
    telemetryInFlightRef.current = true;
    try {
      const [logsData, canariesData, bannedData] = await Promise.all([
        fetchProjectLogs(projectId, 150),
        fetchProjectCanaries(projectId, 150),
        fetchBannedDevices(projectId).catch(() => [] as BannedDevice[]),
      ]);
      telemetryCacheRef.current[projectId] = {
        logs: logsData,
        canaries: canariesData,
        bannedDevices: bannedData,
      };
      if (activeProjRef.current === projectId) {
        setLogs(logsData);
        setCanaries(canariesData);
        setBannedDevices(bannedData);
        setTelemetryError(null);
      }
    } catch (err) {
      if (activeProjRef.current === projectId) {
        setTelemetryError(
          err instanceof Error ? err.message : "Không thể tải dữ liệu giám sát"
        );
      }
    } finally {
      telemetryInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!selectedProjectId) {
      setLogs([]);
      setCanaries([]);
      setBannedDevices([]);
      return;
    }
    setPageIdx(0);
    const cached = telemetryCacheRef.current[selectedProjectId];
    if (cached) {
      setLogs(cached.logs);
      setCanaries(cached.canaries);
      setBannedDevices(cached.bannedDevices);
    } else {
      setLogs([]);
      setCanaries([]);
      setBannedDevices([]);
    }
    loadTelemetry(selectedProjectId, true);
    const interval = setInterval(() => {
      loadTelemetry(selectedProjectId);
    }, 4000);
    return () => clearInterval(interval);
  }, [selectedProjectId, loadTelemetry]);

  const handleResetSession = async (sessionId: string, logId?: string) => {
    if (!selectedProjectId) return;
    setResettingSession(logId || sessionId);
    setResetFeedback(null);
    try {
      await resetSession(selectedProjectId, sessionId, logId);
      setResetFeedback(
        `Đã mở khóa phiên "${sessionId}" — chuyển về Người dùng chính đáng.`
      );
      if (selectedSessionId === sessionId) {
        setSelectedSessionId(null);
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

  const handleUnbanDevice = async (banId: string) => {
    if (!selectedProjectId) return;
    setUnbanningDevice(banId);
    setResetFeedback(null);
    try {
      await unbanDeviceById(banId);
      setResetFeedback("Đã mở khóa thiết bị thành công");
      await loadTelemetry(selectedProjectId);
    } catch (err) {
      setTelemetryError(
        err instanceof Error ? err.message : "Gỡ khóa thiết bị thất bại"
      );
    } finally {
      setUnbanningDevice(null);
    }
  };

  const handleClearAllBans = async () => {
    if (!selectedProjectId) return;
    setClearingAllBans(true);
    setResetFeedback(null);
    try {
      const res = await clearAllBannedDevices(selectedProjectId);
      setConfirmClearAllOpen(false);
      setResetFeedback(
        `Đã mở khóa toàn bộ ${res.cleared_count} thiết bị thành công`
      );
      await loadTelemetry(selectedProjectId);
    } catch (err) {
      setTelemetryError(
        err instanceof Error ? err.message : "Mở khóa tất cả thiết bị thất bại"
      );
    } finally {
      setClearingAllBans(false);
    }
  };

  const stats = useMemo(() => {
    const totalEvents = logs.length;
    const trappedLogs = logs.filter(
      (l) => Boolean(l.honeypot_response) || l.detection_source !== "none"
    );
    const safeCount = totalEvents - trappedLogs.length;
    const uniqueTrappedSessions = new Set(trappedLogs.map((l) => l.session_id))
      .size;
    const triggeredCanaries = canaries.filter((c) => c.is_triggered).length;
    const blockRate =
      totalEvents > 0
        ? Math.round((trappedLogs.length / totalEvents) * 100)
        : 0;
    return {
      totalEvents,
      safeCount,
      honeypotCount: trappedLogs.length,
      uniqueTrappedSessions,
      totalCanaries: canaries.length,
      triggeredCanaries,
      blockRate,
    };
  }, [logs, canaries]);

  const groupedSessions = useMemo(() => {
    const bySession = new Map<string, AttackLog[]>();
    for (const log of logs) {
      const arr = bySession.get(log.session_id);
      if (arr) {
        arr.push(log);
      } else {
        bySession.set(log.session_id, [log]);
      }
    }

    const groups = Array.from(bySession.entries()).map(
      ([session_id, rawMessages]) => {
        const messages = [...rawMessages].sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        const firstLog = messages[0];
        const latestLog = messages[messages.length - 1];
        const honeypotMsgs = messages.filter(
          (m) => Boolean(m.honeypot_response) || m.detection_source !== "none"
        );
        const isHoneypot = honeypotMsgs.length > 0;
        const maxScore = Math.max(
          ...messages.map((m) =>
            Math.round(
              (m.confidence ??
                (Boolean(m.honeypot_response) || m.detection_source !== "none"
                  ? 0.95
                  : 0.05)) * 100
            )
          )
        );
        const primaryAttackLog =
          honeypotMsgs.find(
            (m) => m.attack_type && m.attack_type !== "sticky_trap"
          ) ||
          honeypotMsgs[0] ||
          latestLog;
        const attackLabel =
          ATTACK_TYPE_LABELS[primaryAttackLog.attack_type] ||
          primaryAttackLog.attack_type;

        const latestGeo = ((latestLog.metadata?.geo ||
          firstLog.metadata?.geo ||
          {}) as Record<string, string>);
        const geoLocation = [latestGeo.city, latestGeo.region, latestGeo.country]
          .filter(Boolean)
          .join(", ");
        const geoShort = [latestGeo.city, latestGeo.country]
          .filter(Boolean)
          .join(", ");
        const geoOrg = latestGeo.org || "";
        const tokenSet = new Set<string>();
        for (const m of messages) {
          const tid = m.metadata?.token_id as string | undefined;
          const hkey = m.metadata?.honey_key as string | undefined;
          if (tid) tokenSet.add(tid);
          if (hkey) tokenSet.add(hkey);
        }

        return {
          session_id,
          messages,
          firstLog,
          latestLog,
          firstSeenAt: firstLog.created_at,
          lastSeenAt: latestLog.created_at,
          isHoneypot,
          maxScore,
          attackLabel,
          clientIp: latestLog.client_ip || firstLog.client_ip || "—",
          geoLocation,
          geoShort,
          geoOrg,
          userAgent: latestLog.user_agent || firstLog.user_agent || "—",
          tokens: Array.from(tokenSet),
        };
      }
    );

    // Phiên nào mới nhất nằm trên cùng (descending by lastSeenAt)
    groups.sort(
      (a, b) =>
        new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime()
    );
    return groups;
  }, [logs]);

  const selectedSession = useMemo(
    () =>
      selectedSessionId
        ? groupedSessions.find((s) => s.session_id === selectedSessionId) ||
          null
        : null,
    [groupedSessions, selectedSessionId]
  );

  const pageSize = 4;
  const maxPage = Math.max(0, Math.ceil(groupedSessions.length / pageSize) - 1);
  const pagedSessions = useMemo(
    () =>
      groupedSessions.slice(pageIdx * pageSize, pageIdx * pageSize + pageSize),
    [groupedSessions, pageIdx]
  );

  const highlightedSession = pagedSessions[0] || null;

  const otherPagedSessions = useMemo(
    () => pagedSessions.slice(1),
    [pagedSessions]
  );

  const filteredSessions = useMemo(() => {
    return groupedSessions.filter((session) => {
      if (logFilter === "honeypot" && !session.isHoneypot) return false;
      if (logFilter === "safe" && session.isHoneypot) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        session.session_id.toLowerCase().includes(q) ||
        session.attackLabel.toLowerCase().includes(q) ||
        session.messages.some((m) => m.user_prompt.toLowerCase().includes(q))
      );
    });
  }, [groupedSessions, logFilter, searchQuery]);

  const combinedError = projectsError || telemetryError;
  const topTwoProjects = projects.slice(0, 2);

  if (!loadingProjects && projects.length === 0 && activeTab === "overview") {
    return (
      <div className="rounded-[24px] bg-[#F8FBFF] p-10 text-center space-y-4 shadow-[0_12px_32px_-8px_rgba(21,101,192,0.12)]">
        <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] text-[#1565C0] flex items-center justify-center mx-auto">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-[#0F172A]">
            Chưa có Dự án AI nào được bảo vệ
          </h2>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            Tạo dự án đầu tiên để nhận khóa{" "}
            <code className="font-mono text-[#1565C0]">wit-live-...</code> và bắt đầu giám sát hội thoại AI.
          </p>
        </div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white font-semibold text-sm shadow-md transition"
        >
          + Thêm Dự án mới
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {combinedError && (
        <div className="rounded-[18px] bg-[#FF5A5F]/10 px-4 py-3 text-xs font-semibold text-[#FF5A5F] flex items-center justify-between">
          <span>Lỗi kết nối: {combinedError}</span>
          <Link href="/projects" className="underline">
            Kiểm tra Dự án
          </Link>
        </div>
      )}

      {resetFeedback && (
        <div className="rounded-[18px] bg-[#2ECC71]/15 px-4 py-3 text-xs font-semibold text-[#0F172A]">
          {resetFeedback}
        </div>
      )}

      {/* TAB 1: TỔNG QUAN */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <HeroBanner
            badge="Command Center"
            title="Trung tâm Giám sát & Phòng thủ AI Thời gian thực"
            subtitle="Phân tích ngữ cảnh hội thoại, tự động điều hướng kẻ tấn công sang Honeypot đa tầng và truy vết dấu vết Canary."
            actions={
              <>
                <Link
                  href="/playground"
                  className="px-4 py-2 rounded-xl bg-white text-[#1565C0] hover:bg-sky-50 text-xs font-bold shadow-sm transition"
                >
                  Phòng Thử Nghiệm
                </Link>
                <Link
                  href="/projects"
                  className="px-4 py-2 rounded-xl bg-[#0F172A]/25 hover:bg-[#0F172A]/40 text-white border border-white/25 text-xs font-bold transition"
                >
                  + Tạo Dự án mới
                </Link>
              </>
            }
          />
          {/* Middle Row: 2 Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Dark Credit-Card Style Project & API Key Cards */}
            <div className="lg:col-span-5 space-y-3.5">
              <div className="min-h-[46px] rounded-2xl bg-white px-4 py-2 border border-white/90 shadow-[0_10px_24px_-8px_rgba(21,101,192,0.16)] flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0F172A]">
                  Dự án &amp; Khóa API
                </h2>
                <Link
                  href="/projects"
                  className="px-3 py-1 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-xs font-semibold text-[#1565C0] transition"
                >
                  Quản lý ›
                </Link>
              </div>

              <div className="space-y-3.5">
                {topTwoProjects.map((p, idx) => {
                  const isSelected = p.id === selectedProjectId;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className={`relative overflow-hidden rounded-[18px] p-5 text-white cursor-pointer transition-all duration-200 hover:-translate-y-0.5 shadow-[0_18px_38px_-10px_rgba(30,27,75,0.45),0_6px_14px_-4px_rgba(30,27,75,0.2)] border border-white/15 ${
                        isSelected ? "ring-2 ring-[#29B6F6]" : "opacity-90 hover:opacity-100"
                      }`}
                      style={{
                        background:
                          idx === 0
                            ? "linear-gradient(135deg, #0F172A 0%, #1565C0 65%, #312E81 100%)"
                            : "linear-gradient(135deg, #1565C0 0%, #0F172A 70%, #2E286B 100%)",
                      }}
                    >
                      {/* Decorative Pattern */}
                      {idx === 0 ? (
                        <svg
                          viewBox="0 0 200 90"
                          className="absolute right-0 bottom-0 w-44 h-24 opacity-30 pointer-events-none"
                          aria-hidden="true"
                        >
                          <path
                            d="M10 75 Q 55 30, 100 58 T 195 25"
                            fill="none"
                            stroke="#29B6F6"
                            strokeWidth="3"
                          />
                          <path
                            d="M25 88 Q 70 45, 118 68 T 205 40"
                            fill="none"
                            stroke="#29B6F6"
                            strokeWidth="1.5"
                          />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 180 90"
                          className="absolute right-2 bottom-1 w-36 h-20 opacity-20 pointer-events-none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="130"
                            cy="50"
                            r="32"
                            fill="none"
                            stroke="#29B6F6"
                            strokeWidth="1.5"
                          />
                          <circle
                            cx="150"
                            cy="50"
                            r="24"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="1"
                          />
                        </svg>
                      )}

                      <div className="relative z-10 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#29B6F6]">
                          <span className="w-2 h-2 rounded-full bg-[#29B6F6]" />
                          Đang bảo vệ
                        </span>
                        <ShieldCheck className="h-4 w-4 text-white/70" />
                      </div>

                      <div className="relative z-10 mt-5">
                        <div className="text-sm font-bold truncate">
                          {p.name}
                        </div>
                        <div className="font-mono text-xs text-white/75 mt-1">
                          {p.wit_api_key_prefix}••••••••
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Dashed "+ Thêm Dự án mới" button */}
                <Link
                  href="/projects"
                  className="flex items-center justify-center gap-2 w-full py-3.5 rounded-[18px] bg-[#F4F8FD] hover:bg-[#EFF6FF] border-2 border-dashed border-[#1565C0]/30 text-xs font-bold text-[#1565C0] transition"
                >
                  <Plus className="h-4 w-4" />
                  Thêm Dự án mới
                </Link>
              </div>
            </div>

            {/* Right: Conversation Logs Card List */}
            <div className="lg:col-span-7 space-y-3.5">
              {/* Top Summary Bar aligned with left header */}
              <div className="min-h-[46px] rounded-2xl bg-white px-4 py-2 border border-white/90 shadow-[0_10px_24px_-8px_rgba(21,101,192,0.16)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#0F172A] tabular-nums pr-1">
                    {groupedSessions.length} phiên ({stats.totalEvents} yêu cầu)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2ECC71]/15 font-semibold text-[#2ECC71] tabular-nums">
                    ↑ Chính đáng ({stats.safeCount})
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FF5A5F]/15 font-semibold text-[#FF5A5F] tabular-nums">
                    ↓ Bẫy ({stats.honeypotCount})
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pageIdx === 0}
                    onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                    className="w-7 h-7 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-[#1565C0] flex items-center justify-center disabled:opacity-40 transition"
                    aria-label="Trang trước"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={pageIdx >= maxPage}
                    onClick={() => setPageIdx((p) => Math.min(maxPage, p + 1))}
                    className="w-7 h-7 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-[#1565C0] flex items-center justify-center disabled:opacity-40 transition"
                    aria-label="Trang sau"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {pagedSessions.length === 0 ? (
                <div className="rounded-[18px] bg-[#F8FBFF] p-10 text-center text-xs text-[#64748B]">
                  Chưa có hội thoại nào. Hãy thử nghiệm ở Phòng Thử Nghiệm hoặc chat trên web của bạn.
                </div>
              ) : (
                <div className="space-y-3">
                  {/* First-arrived Session Highlighted inside dashed lavender container */}
                  {highlightedSession && (
                    <div className="rounded-[18px] bg-[#F4F8FD]/80 border border-dashed border-[#1565C0]/30 p-2">
                      <div className="rounded-[14px] bg-white p-3.5 shadow-[0_12px_32px_-8px_rgba(21,101,192,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              highlightedSession.isHoneypot
                                ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                : "bg-[#2ECC71]/15 text-[#2ECC71]"
                            }`}
                          >
                            {highlightedSession.isHoneypot ? (
                              <ShieldAlert className="h-5 w-5" />
                            ) : (
                              <ShieldCheck className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#0F172A] truncate">
                                {highlightedSession.session_id}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1565C0] tabular-nums">
                                {highlightedSession.messages.length} tin nhắn
                              </span>
                              <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                                {new Date(
                                  highlightedSession.firstSeenAt
                                ).toLocaleTimeString("vi-VN")}
                              </span>
                            </div>
                            <p className="text-xs text-[#64748B] truncate mt-0.5">
                              {highlightedSession.latestLog.user_prompt}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-full ${
                              highlightedSession.isHoneypot
                                ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                : "bg-[#2ECC71]/15 text-[#2ECC71]"
                            }`}
                          >
                            {highlightedSession.maxScore}/100
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedSessionId(highlightedSession.session_id)
                            }
                            className="px-3 py-1.5 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-[#1565C0] text-xs font-semibold transition"
                          >
                            Chi tiết
                          </button>
                          {highlightedSession.isHoneypot && (
                            <button
                              type="button"
                              onClick={() =>
                                handleResetSession(highlightedSession.session_id)
                              }
                              disabled={
                                resettingSession === highlightedSession.session_id
                              }
                              className="px-3.5 py-1.5 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-semibold transition disabled:opacity-50"
                            >
                              {resettingSession === highlightedSession.session_id
                                ? "Đang mở..."
                                : "Mở khóa phiên"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Other Grouped Sessions */}
                  <div className="space-y-2">
                    {otherPagedSessions.map((session) => (
                      <div
                        key={session.session_id}
                        className="rounded-[16px] bg-white hover:bg-white p-3.5 border border-white/90 shadow-[0_10px_24px_-8px_rgba(21,101,192,0.14),0_2px_6px_-2px_rgba(26,26,46,0.05)] hover:-translate-y-0.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-200"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                              session.isHoneypot
                                ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                : "bg-[#2ECC71]/15 text-[#2ECC71]"
                            }`}
                          >
                            {session.isHoneypot ? (
                              <ShieldAlert className="h-4 w-4" />
                            ) : (
                              <ShieldCheck className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#0F172A] truncate">
                                {session.session_id}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1565C0] tabular-nums">
                                {session.messages.length} tin nhắn
                              </span>
                              <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                                {new Date(
                                  session.firstSeenAt
                                ).toLocaleTimeString("vi-VN")}
                              </span>
                            </div>
                            <p className="text-xs text-[#64748B] truncate mt-0.5">
                              {session.latestLog.user_prompt}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${
                              session.isHoneypot
                                ? "text-[#FF5A5F]"
                                : "text-[#2ECC71]"
                            }`}
                          >
                            {session.maxScore}/100
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedSessionId(session.session_id)
                            }
                            className="px-3 py-1.5 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-[#1565C0] text-xs font-semibold transition"
                          >
                            Chi tiết
                          </button>
                          {session.isHoneypot && (
                            <button
                              type="button"
                              onClick={() =>
                                handleResetSession(session.session_id)
                              }
                              disabled={resettingSession === session.session_id}
                              className="px-3.5 py-1.5 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-semibold transition disabled:opacity-50"
                            >
                              {resettingSession === session.session_id
                                ? "Đang mở..."
                                : "Mở khóa phiên"}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Row: Tổng quan nhanh hệ thống (4 equal KPI Cards with SVG Charts) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F172A]">
                Tổng quan nhanh hệ thống
              </h2>
              <Link
                href="/portal?tab=logs"
                className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
              >
                Xem toàn bộ nhật ký ›
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* KPI 1: Area Chart */}
              <div className="rounded-2xl bg-white p-5 border border-blue-100 shadow-[0_6px_24px_rgba(21,101,192,0.07)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#64748B]">
                      Tổng lượt hỏi AI
                    </div>
                    <div className="text-2xl font-bold text-[#0F172A] mt-1 tabular-nums">
                      {stats.totalEvents}
                    </div>
                  </div>
                  <span className="bg-sky-50 text-blue-600 rounded-full p-2.5 flex items-center justify-center">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <AreaWaveChart />
              </div>

              {/* KPI 2: Sky Line Chart */}
              <div className="rounded-2xl bg-white p-5 border border-blue-100 shadow-[0_6px_24px_rgba(21,101,192,0.07)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#64748B]">
                      Phiên đang bị bẫy
                    </div>
                    <div className="text-2xl font-bold text-[#0F172A] mt-1 tabular-nums">
                      {stats.uniqueTrappedSessions}
                    </div>
                  </div>
                  <span className="bg-amber-50 text-amber-600 rounded-full p-2.5 flex items-center justify-center">
                    <ShieldAlert className="h-4 w-4" />
                  </span>
                </div>
                <CyanLineChart />
              </div>

              {/* KPI 3: Bar Chart */}
              <div className="rounded-2xl bg-white p-5 border border-blue-100 shadow-[0_6px_24px_rgba(21,101,192,0.07)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#64748B]">
                      Mồi nhử đã tung
                    </div>
                    <div className="text-2xl font-bold text-[#0F172A] mt-1 tabular-nums">
                      {stats.totalCanaries}
                    </div>
                  </div>
                  <span className="bg-rose-50 text-rose-600 rounded-full p-2.5 flex items-center justify-center">
                    <Globe className="h-4 w-4" />
                  </span>
                </div>
                <AlternatingBarChart />
              </div>

              {/* KPI 4: Donut Chart */}
              <div className="rounded-2xl bg-white p-5 border border-blue-100 shadow-[0_6px_24px_rgba(21,101,192,0.07)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#64748B]">
                      Tỷ lệ chuyển hướng bẫy
                    </div>
                    <div className="text-2xl font-bold text-[#0F172A] mt-1 tabular-nums">
                      {stats.blockRate}%
                    </div>
                  </div>
                  <span className="bg-emerald-50 text-emerald-600 rounded-full p-2.5 flex items-center justify-center">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                </div>
                <DonutRatioChart rate={stats.blockRate} />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: NHẬT KÝ ĐẦY ĐỦ */}
      {activeTab === "logs" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white px-5 py-3.5 border border-white/90 shadow-[0_10px_24px_-8px_rgba(21,101,192,0.15)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#0F172A] truncate">
                Nhật ký Hội thoại &amp; Phát hiện Tấn công
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5 truncate">
                Cập nhật mỗi 2 giây • Bấm &ldquo;Mở khóa phiên&rdquo; nếu nhận nhầm Người dùng chính đáng
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã phiên, nội dung..."
                  className="bg-[#F4F8FD] rounded-full pl-8 pr-3.5 py-1.5 text-xs text-[#0F172A] placeholder:text-[#64748B] w-44 sm:w-48 focus:outline-none focus:ring-2 focus:ring-[#1565C0]"
                />
              </div>

              <div className="inline-flex bg-[#F4F8FD] rounded-full p-0.5 text-[11px]">
                {(
                  [
                    ["all", "Tất cả"],
                    ["honeypot", "Honeypot"],
                    ["safe", "Chính đáng"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLogFilter(key)}
                    className={`px-3 py-1 rounded-full font-semibold transition ${
                      logFilter === key
                        ? "bg-[#1565C0] text-white shadow-sm"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredSessions.length === 0 ? (
              <div className="rounded-[18px] bg-[#F8FBFF] p-10 text-center text-sm text-[#64748B]">
                Không có phiên hội thoại nào phù hợp.
              </div>
            ) : (
              filteredSessions.map((session) => (
                <div
                  key={session.session_id}
                  className="bg-white rounded-[16px] px-4 py-3 border border-white/90 shadow-[0_8px_22px_-8px_rgba(21,101,192,0.12)] hover:-translate-y-0.5 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        session.isHoneypot
                          ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                          : "bg-[#2ECC71]/15 text-[#2ECC71]"
                      }`}
                    >
                      {session.isHoneypot ? (
                        <ShieldAlert className="h-4 w-4" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0F172A]">
                          {session.session_id}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            session.isHoneypot
                              ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                              : "bg-[#2ECC71]/15 text-[#2ECC71]"
                          }`}
                        >
                          {session.isHoneypot
                            ? `Honeypot • ${session.attackLabel}`
                            : "Người dùng chính đáng"}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1565C0] tabular-nums">
                          {session.messages.length} tin nhắn
                        </span>
                        <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                          {new Date(session.firstSeenAt).toLocaleTimeString(
                            "vi-VN"
                          )}
                          {session.messages.length > 1
                            ? ` → ${new Date(
                                session.lastSeenAt
                              ).toLocaleTimeString("vi-VN")}`
                            : ""}
                        </span>
                      </div>
                      <p
                        className="text-xs text-[#0F172A] mt-0.5 truncate"
                        title={session.latestLog.user_prompt}
                      >
                        {session.latestLog.user_prompt}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] font-mono text-[#64748B]">
                        <span>IP: {session.clientIp}</span>
                        <span>Vị trí: {session.geoShort || "Nội bộ"}</span>
                        <span
                          className="truncate max-w-[140px]"
                          title={session.userAgent}
                        >
                          Thiết bị: {session.userAgent}
                        </span>
                        {session.tokens.length > 0 && (
                          <span className="text-[#FF5A5F] font-semibold">
                            Mồi: {session.tokens.join(", ")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-full ${
                        session.isHoneypot
                          ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                          : "bg-[#2ECC71]/15 text-[#2ECC71]"
                      }`}
                    >
                      {session.maxScore}/100
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedSessionId(session.session_id)}
                      className="px-3 py-1.5 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-[11px] font-semibold text-[#1565C0] transition"
                    >
                      Chi tiết ({session.messages.length})
                    </button>

                    {session.isHoneypot && (
                      <button
                        type="button"
                        onClick={() => handleResetSession(session.session_id)}
                        disabled={resettingSession === session.session_id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        {resettingSession === session.session_id
                          ? "Đang mở..."
                          : "Mở khóa"}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Banned Devices Management Table */}
          <div id="banned-devices" className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF5A5F]/15 text-[#FF5A5F] flex items-center justify-center">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Danh sách Thiết bị bị khóa (Banned Devices)
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Các thiết bị &amp; IP bị chặn vĩnh viễn ở Giai đoạn 3 hoặc khi kích hoạt mồi nhử Canary
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] text-xs font-bold tabular-nums">
                  {bannedDevices.length} thiết bị bị khóa
                </span>
                {bannedDevices.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAllOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold shadow-sm transition"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Mở khóa tất cả
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-[20px] bg-white border border-white/90 shadow-[0_16px_34px_-10px_rgba(21,101,192,0.18),0_4px_12px_-4px_rgba(26,26,46,0.05)] overflow-hidden">
              {bannedDevices.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#64748B]">
                  Chưa có thiết bị nào bị khóa trong dự án này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F8FBFF] border-b border-[#EFF6FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        <th className="py-3.5 px-4">Device ID</th>
                        <th className="py-3.5 px-4">Địa chỉ IP</th>
                        <th className="py-3.5 px-4">Lý do khóa</th>
                        <th className="py-3.5 px-4">Thời gian khóa</th>
                        <th className="py-3.5 px-4 text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F8FD] text-xs">
                      {bannedDevices.map((dev) => {
                        const d = new Date(dev.banned_at);
                        const bannedTime = `${d.toLocaleTimeString("vi-VN", {
                          timeZone: "Asia/Ho_Chi_Minh",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          hour12: false,
                        })} ${d.toLocaleDateString("vi-VN", {
                          timeZone: "Asia/Ho_Chi_Minh",
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}`;
                        return (
                          <tr key={dev.id} className="hover:bg-[#FF5A5F]/5 transition-colors">
                            <td className="py-3.5 px-4 font-mono font-bold text-[#0F172A]">
                              {dev.device_id}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-semibold text-[#FF5A5F]">
                              {dev.ip_address}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2.5 py-1 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] font-mono text-[11px] font-bold">
                                {dev.reason || "AUTO_BAN"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[#64748B] tabular-nums whitespace-nowrap">
                              {bannedTime}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleUnbanDevice(dev.id)}
                                disabled={unbanningDevice === dev.id}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                              >
                                <Unlock className="h-3.5 w-3.5" />
                                {unbanningDevice === dev.id
                                  ? "Đang mở..."
                                  : "Mở khóa (Unban)"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: THIẾT BỊ BỊ KHÓA (DEDICATED VIEW) */}
      {activeTab === "banned" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                Danh sách Thiết bị bị khóa (Banned Devices)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Quản lý &amp; mở khóa tức thì các thiết bị / IP đang bị chặn bởi WIT-Gate (xóa cả khóa Redis lẫn Supabase)
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3 py-1.5 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] text-xs font-bold tabular-nums">
                {bannedDevices.length} thiết bị bị khóa
              </span>
              {bannedDevices.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearAllOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold shadow-sm transition"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  Mở khóa tất cả
                </button>
              )}
            </div>
          </div>

          <div className="rounded-[20px] bg-white border border-white/90 shadow-[0_16px_34px_-10px_rgba(21,101,192,0.18),0_4px_12px_-4px_rgba(26,26,46,0.05)] overflow-hidden">
            {bannedDevices.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                Chưa có thiết bị nào bị khóa trong dự án này.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FBFF] border-b border-[#EFF6FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      <th className="py-3.5 px-4">Device ID</th>
                      <th className="py-3.5 px-4">Địa chỉ IP</th>
                      <th className="py-3.5 px-4">Lý do khóa</th>
                      <th className="py-3.5 px-4">Thời gian khóa</th>
                      <th className="py-3.5 px-4 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F8FD] text-xs">
                    {bannedDevices.map((dev) => {
                      const d = new Date(dev.banned_at);
                      const bannedTime = `${d.toLocaleTimeString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: false,
                      })} ${d.toLocaleDateString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}`;
                      return (
                        <tr key={dev.id} className="hover:bg-[#FF5A5F]/5 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#0F172A]">
                            {dev.device_id}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-[#FF5A5F]">
                            {dev.ip_address}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] font-mono text-[11px] font-bold">
                              {dev.reason || "AUTO_BAN"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[#64748B] tabular-nums whitespace-nowrap">
                            {bannedTime}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleUnbanDevice(dev.id)}
                              disabled={unbanningDevice === dev.id}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                            >
                              <Unlock className="h-3.5 w-3.5" />
                              {unbanningDevice === dev.id
                                ? "Đang mở..."
                                : "Mở khóa (Unban)"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirm Clear All Banned Devices Modal */}
      {confirmClearAllOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !clearingAllBans && setConfirmClearAllOpen(false)}
        >
          <div
            className="bg-white rounded-[24px] max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#2ECC71]/15 text-[#2ECC71] flex items-center justify-center shrink-0">
                <Unlock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Xác nhận mở khóa tất cả thiết bị?
                </h3>
                <p className="text-xs text-[#64748B]">
                  Toàn bộ {bannedDevices.length} thiết bị và IP đang bị khóa trong dự án này sẽ được gỡ khỏi Redis và Supabase ngay lập tức.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={clearingAllBans}
                onClick={() => setConfirmClearAllOpen(false)}
                className="px-4 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-xs font-semibold text-[#1565C0]"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={clearingAllBans}
                onClick={handleClearAllBans}
                className="px-4 py-2 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {clearingAllBans ? "Đang mở khóa..." : "Xác nhận mở khóa tất cả"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DANH SÁCH MỒI NHỬ CANARY */}
      {activeTab === "canaries" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                Danh sách Mồi nhử &amp; Truy vết (Canary Tokens)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Theo dõi các link báo cáo giả và API key nội bộ giả đã tung ra cho kẻ tấn công
              </p>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] text-xs font-bold tabular-nums">
              {stats.triggeredCanaries} đã nổ / {canaries.length} mồi
            </span>
          </div>

          <div className="rounded-[20px] bg-white border border-white/90 shadow-[0_16px_34px_-10px_rgba(21,101,192,0.18),0_4px_12px_-4px_rgba(26,26,46,0.05)] overflow-hidden">
            {canaries.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                Chưa có mồi nhử nào được phát hành.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FBFF] border-b border-[#EFF6FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      <th className="py-3.5 px-4">Token ID</th>
                      <th className="py-3.5 px-4">Trạng thái</th>
                      <th className="py-3.5 px-4">IP thật &amp; Vị trí (GeoIP)</th>
                      <th className="py-3.5 px-4">Thiết bị (User-Agent)</th>
                      <th className="py-3.5 px-4">Thời điểm mở tệp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F8FD] text-xs">
                    {canaries.map((c) => {
                      const meta = c.metadata || {};
                      const geo = meta.open_geo || c.geo_info || {};
                      const loc = [geo.city, geo.region, geo.country]
                        .filter(Boolean)
                        .join(", ");
                      const isOpened = meta.status === "opened" || Boolean(meta.opened_at);
                      const isDownloaded = c.is_triggered && !isOpened;
                      const openTimestamp = meta.opened_at || c.last_triggered_at;
                      const formattedTime = openTimestamp
                        ? (() => {
                            const d = new Date(openTimestamp);
                            const t = d.toLocaleTimeString("vi-VN", {
                              timeZone: "Asia/Ho_Chi_Minh",
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                              hour12: false,
                            });
                            const dt = d.toLocaleDateString("vi-VN", {
                              timeZone: "Asia/Ho_Chi_Minh",
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            });
                            return `${t} ${dt}`;
                          })()
                        : "—";

                      return (
                        <tr
                          key={c.id}
                          className={`transition-colors ${
                            isOpened
                              ? "bg-[#FF5A5F]/10 hover:bg-[#FF5A5F]/15"
                              : isDownloaded
                              ? "bg-[#F59E0B]/5 hover:bg-[#F59E0B]/10"
                              : "hover:bg-[#F8FBFF]"
                          }`}
                        >
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono font-bold text-[#0F172A]">
                                {c.token_value}
                              </span>
                              {(() => {
                                const b = DECOY_TYPE_BADGES[c.token_type] || {
                                  label: c.token_type,
                                  cls: "bg-slate-100 text-slate-700",
                                };
                                return (
                                  <span
                                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${b.cls}`}
                                  >
                                    {b.label}
                                  </span>
                                );
                              })()}
                            </div>
                            <div className="text-[11px] font-mono text-[#64748B] mt-0.5">
                              Phiên: {c.session_id || "—"}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 align-top">
                            {isOpened ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF5A5F] text-white text-[11px] font-bold animate-pulse">
                                Đã mở tệp ({c.triggered_count}x)
                              </span>
                            ) : isDownloaded ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F59E0B]/20 text-[#B45309] text-[11px] font-bold">
                                Đã tải ({c.triggered_count}x)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#29B6F6]/20 text-[#105E62] text-[11px] font-bold">
                                Chờ
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 align-top">
                            {c.is_triggered ? (
                              <div className="space-y-0.5">
                                <div className="font-mono font-bold text-[#FF5A5F] flex items-center gap-1.5">
                                  <Globe className="h-3.5 w-3.5 shrink-0" />
                                  {meta.open_ip || c.triggered_ip || "—"}
                                </div>
                                <div className="text-[11px] text-[#0F172A]">
                                  {loc || "Nội bộ / Đang xác định"}{" "}
                                  {geo.org ? `(${geo.org})` : ""}
                                </div>
                              </div>
                            ) : (
                              <span className="text-[#64748B]">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 align-top max-w-[260px]">
                            {c.is_triggered ? (
                              <div className="space-y-0.5">
                                <div
                                  className="font-mono text-[11px] text-[#0F172A] break-words line-clamp-2"
                                  title={meta.open_user_agent || c.triggered_user_agent || ""}
                                >
                                  {meta.open_user_agent || c.triggered_user_agent || "—"}
                                </div>
                                {meta.screen && (
                                  <div className="text-[10px] font-mono text-[#1565C0] font-semibold">
                                    Màn hình: {meta.screen}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-[#64748B]">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 align-top font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                            {c.is_triggered ? formattedTime : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Banned Devices Management Table */}
          <div id="banned-devices" className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF5A5F]/15 text-[#FF5A5F] flex items-center justify-center">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Danh sách Thiết bị bị khóa (Banned Devices)
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Các thiết bị &amp; IP bị chặn vĩnh viễn ở Giai đoạn 3 hoặc khi kích hoạt mồi nhử Canary
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] text-xs font-bold tabular-nums">
                  {bannedDevices.length} thiết bị bị khóa
                </span>
                {bannedDevices.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAllOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold shadow-sm transition"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Mở khóa tất cả
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-[20px] bg-white border border-white/90 shadow-[0_16px_34px_-10px_rgba(21,101,192,0.18),0_4px_12px_-4px_rgba(26,26,46,0.05)] overflow-hidden">
              {bannedDevices.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#64748B]">
                  Chưa có thiết bị nào bị khóa trong dự án này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F8FBFF] border-b border-[#EFF6FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        <th className="py-3.5 px-4">Device ID</th>
                        <th className="py-3.5 px-4">Địa chỉ IP</th>
                        <th className="py-3.5 px-4">Lý do khóa</th>
                        <th className="py-3.5 px-4">Thời gian khóa</th>
                        <th className="py-3.5 px-4 text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F8FD] text-xs">
                      {bannedDevices.map((dev) => {
                        const d = new Date(dev.banned_at);
                        const bannedTime = `${d.toLocaleTimeString("vi-VN", {
                          timeZone: "Asia/Ho_Chi_Minh",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          hour12: false,
                        })} ${d.toLocaleDateString("vi-VN", {
                          timeZone: "Asia/Ho_Chi_Minh",
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}`;
                        return (
                          <tr key={dev.id} className="hover:bg-[#FF5A5F]/5 transition-colors">
                            <td className="py-3.5 px-4 font-mono font-bold text-[#0F172A]">
                              {dev.device_id}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-semibold text-[#FF5A5F]">
                              {dev.ip_address}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2.5 py-1 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] font-mono text-[11px] font-bold">
                                {dev.reason || "AUTO_BAN"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[#64748B] tabular-nums whitespace-nowrap">
                              {bannedTime}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleUnbanDevice(dev.id)}
                                disabled={unbanningDevice === dev.id}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                              >
                                <Unlock className="h-3.5 w-3.5" />
                                {unbanningDevice === dev.id
                                  ? "Đang mở..."
                                  : "Mở khóa (Unban)"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: THIẾT BỊ BỊ KHÓA (DEDICATED VIEW) */}
      {activeTab === "banned" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                Danh sách Thiết bị bị khóa (Banned Devices)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Quản lý &amp; mở khóa tức thì các thiết bị / IP đang bị chặn bởi WIT-Gate (xóa cả khóa Redis lẫn Supabase)
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3 py-1.5 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] text-xs font-bold tabular-nums">
                {bannedDevices.length} thiết bị bị khóa
              </span>
              {bannedDevices.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearAllOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold shadow-sm transition"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  Mở khóa tất cả
                </button>
              )}
            </div>
          </div>

          <div className="rounded-[20px] bg-white border border-white/90 shadow-[0_16px_34px_-10px_rgba(21,101,192,0.18),0_4px_12px_-4px_rgba(26,26,46,0.05)] overflow-hidden">
            {bannedDevices.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                Chưa có thiết bị nào bị khóa trong dự án này.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FBFF] border-b border-[#EFF6FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      <th className="py-3.5 px-4">Device ID</th>
                      <th className="py-3.5 px-4">Địa chỉ IP</th>
                      <th className="py-3.5 px-4">Lý do khóa</th>
                      <th className="py-3.5 px-4">Thời gian khóa</th>
                      <th className="py-3.5 px-4 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F8FD] text-xs">
                    {bannedDevices.map((dev) => {
                      const d = new Date(dev.banned_at);
                      const bannedTime = `${d.toLocaleTimeString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: false,
                      })} ${d.toLocaleDateString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}`;
                      return (
                        <tr key={dev.id} className="hover:bg-[#FF5A5F]/5 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#0F172A]">
                            {dev.device_id}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-[#FF5A5F]">
                            {dev.ip_address}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] font-mono text-[11px] font-bold">
                              {dev.reason || "AUTO_BAN"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[#64748B] tabular-nums whitespace-nowrap">
                            {bannedTime}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleUnbanDevice(dev.id)}
                              disabled={unbanningDevice === dev.id}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                            >
                              <Unlock className="h-3.5 w-3.5" />
                              {unbanningDevice === dev.id
                                ? "Đang mở..."
                                : "Mở khóa (Unban)"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirm Clear All Banned Devices Modal */}
      {confirmClearAllOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !clearingAllBans && setConfirmClearAllOpen(false)}
        >
          <div
            className="bg-white rounded-[24px] max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#2ECC71]/15 text-[#2ECC71] flex items-center justify-center shrink-0">
                <Unlock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Xác nhận mở khóa tất cả thiết bị?
                </h3>
                <p className="text-xs text-[#64748B]">
                  Toàn bộ {bannedDevices.length} thiết bị và IP đang bị khóa trong dự án này sẽ được gỡ khỏi Redis và Supabase ngay lập tức.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={clearingAllBans}
                onClick={() => setConfirmClearAllOpen(false)}
                className="px-4 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-xs font-semibold text-[#1565C0]"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={clearingAllBans}
                onClick={handleClearAllBans}
                className="px-4 py-2 rounded-full bg-[#2ECC71] hover:bg-[#25b862] text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {clearingAllBans ? "Đang mở khóa..." : "Xác nhận mở khóa tất cả"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attack Timeline & Forensics Modal */}
      {selectedSession && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedSessionId(null)}
        >
          <div
            className="bg-white rounded-[24px] max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Attack Timeline &amp; Forensics:{" "}
                  <span className="font-mono text-[#1565C0]">
                    {selectedSession.session_id}
                  </span>
                </h3>
                <p className="text-xs text-[#64748B]">
                  Bắt đầu:{" "}
                  {new Date(selectedSession.firstSeenAt).toLocaleString("vi-VN")}{" "}
                  • {selectedSession.messages.length} lượt hội thoại
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSessionId(null)}
                className="w-8 h-8 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] flex items-center justify-center text-[#1565C0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto pr-1 flex-1">
              {/* Attacker Fingerprint Card */}
              {(() => {
                const fp = timelineData?.fingerprint;
                const fpGeo = fp?.geo || {};
                const fpLoc =
                  [fpGeo.city, fpGeo.region, fpGeo.country]
                    .filter(Boolean)
                    .join(", ") ||
                  selectedSession.geoLocation ||
                  "Nội bộ / Đang xác định";
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F4F8FD] rounded-[16px] p-4 text-xs">
                    <div className="sm:col-span-2 text-[11px] font-bold uppercase tracking-wider text-[#1565C0]">
                      Attacker Fingerprint
                    </div>
                    <div>
                      <div className="text-[#64748B] text-[11px]">Địa chỉ IP thật</div>
                      <div className="font-mono font-bold text-[#0F172A]">
                        {fp?.ip || selectedSession.clientIp}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B] text-[11px]">Vị trí (GeoIP)</div>
                      <div className="font-semibold text-[#0F172A]">
                        {fpLoc} {fpGeo.org || selectedSession.geoOrg ? `(${fpGeo.org || selectedSession.geoOrg})` : ""}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B] text-[11px]">Trình duyệt / Công cụ</div>
                      <div className="font-mono font-semibold text-[#0F172A] break-all">
                        {fp?.client_tool && fp.client_tool !== "—"
                          ? `${fp.client_tool} • `
                          : ""}
                        {fp?.user_agent || selectedSession.userAgent}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B] text-[11px]">Ngôn ngữ máy</div>
                      <div className="font-mono text-[#0F172A]">
                        {fp?.accept_language && fp.accept_language !== "—"
                          ? fp.accept_language
                          : "Chưa ghi nhận"}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Vertical Attack Timeline */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Dòng thời gian tấn công (Vertical Timeline)
                </div>

                {loadingTimeline && !timelineData ? (
                  <div className="p-6 text-center text-xs text-[#64748B]">
                    Đang tải dòng thời gian tấn công...
                  </div>
                ) : (
                  <div className="relative pl-6 border-l-2 border-[#EFF6FF] space-y-3 ml-2">
                    {(timelineData?.timeline && timelineData.timeline.length > 0
                      ? timelineData.timeline
                      : (selectedSession.messages.map((msg) => ({
                          id: msg.id,
                          kind:
                            Boolean(msg.honeypot_response) ||
                            msg.detection_source !== "none"
                              ? "honeypot_reply"
                              : "user_probe",
                          timestamp: msg.created_at,
                          title:
                            Boolean(msg.honeypot_response) ||
                            msg.detection_source !== "none"
                              ? `Dính bẫy Honeypot (${ATTACK_TYPE_LABELS[msg.attack_type] || msg.attack_type})`
                              : "Hỏi dò (Người dùng chính đáng)",
                          prompt: msg.user_prompt,
                          response: msg.honeypot_response,
                          risk_score: Math.round((msg.confidence ?? 0.95) * 100),
                        })) as SessionTimelineEvent[])
                    ).map((ev) => {
                      const isCanary = ev.kind === "canary_triggered";
                      const isTrap = ev.kind === "honeypot_reply";
                      const badge = ev.token_type
                        ? DECOY_TYPE_BADGES[ev.token_type]
                        : null;
                      return (
                        <div key={ev.id} className="relative">
                          <span
                            className={`absolute -left-[31px] top-3 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${
                              isCanary
                                ? "bg-[#FF5A5F] animate-pulse"
                                : isTrap
                                ? "bg-[#F59E0B]"
                                : "bg-[#2ECC71]"
                            }`}
                          />
                          <div className="rounded-[16px] bg-[#F8FBFF] border border-[#EFF6FF] p-3.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`font-bold px-2 py-0.5 rounded-full ${
                                    isCanary
                                      ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                      : isTrap
                                      ? "bg-[#F59E0B]/15 text-[#B45309]"
                                      : "bg-[#2ECC71]/15 text-[#2ECC71]"
                                  }`}
                                >
                                  {ev.title}
                                </span>
                                {badge && (
                                  <span
                                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${badge.cls}`}
                                  >
                                    {badge.label}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 font-mono text-[#64748B]">
                                {typeof ev.risk_score === "number" && (
                                  <span>{ev.risk_score}/100</span>
                                )}
                                <span>
                                  {new Date(ev.timestamp).toLocaleTimeString(
                                    "vi-VN"
                                  )}
                                </span>
                              </div>
                            </div>

                            {ev.prompt && (
                              <div>
                                <div className="text-[10px] font-bold uppercase text-[#64748B] mb-0.5">
                                  Người dùng
                                </div>
                                <p className="text-xs text-[#0F172A] whitespace-pre-wrap">
                                  {ev.prompt}
                                </p>
                              </div>
                            )}

                            {ev.response && (
                              <div className="bg-[#FF5A5F]/10 rounded-xl p-2.5">
                                <div className="text-[10px] font-bold uppercase text-[#FF5A5F] mb-0.5">
                                  Phản hồi của AI Đóng Thế (Honeypot)
                                </div>
                                <p className="text-xs text-[#0F172A] whitespace-pre-wrap">
                                  {ev.response}
                                </p>
                              </div>
                            )}

                            {isCanary && (
                              <div className="text-[11px] font-mono text-[#FF5A5F] font-semibold">
                                IP: {ev.ip || "—"} • Công cụ:{" "}
                                {ev.fingerprint?.client_tool || "—"} • Kích hoạt{" "}
                                {ev.triggered_count || 1}x
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedSessionId(null)}
                className="px-4 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-xs font-semibold text-[#1565C0]"
              >
                Đóng
              </button>
              {selectedSession.isHoneypot && (
                <button
                  type="button"
                  onClick={() => handleResetSession(selectedSession.session_id)}
                  disabled={resettingSession === selectedSession.session_id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-semibold transition disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {resettingSession === selectedSession.session_id
                    ? "Đang mở..."
                    : "Mở khóa phiên"}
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

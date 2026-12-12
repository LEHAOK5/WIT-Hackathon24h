"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Globe,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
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

function AreaWaveChart() {
  return (
    <svg viewBox="0 0 180 64" className="w-full h-14 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="areaIndigo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4B3B9B" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#4B3B9B" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <path
        d="M0 54 C24 44, 38 18, 62 28 C84 37, 98 12, 122 22 C144 31, 158 8, 180 14 L180 64 L0 64 Z"
        fill="url(#areaIndigo)"
      />
      <path
        d="M0 54 C24 44, 38 18, 62 28 C84 37, 98 12, 122 22 C144 31, 158 8, 180 14"
        fill="none"
        stroke="#4B3B9B"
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
          <stop offset="0%" stopColor="#38D9D6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#38D9D6" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M8 44 L44 30 L80 38 L116 18 L152 24 L174 10 L174 60 L8 60 Z"
        fill="url(#cyanGlow)"
      />
      <path
        d="M8 44 L44 30 L80 38 L116 18 L152 24 L174 10"
        fill="none"
        stroke="#38D9D6"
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
          stroke="#38D9D6"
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
          fill={i % 2 === 0 ? "#4B3B9B" : "#38D9D6"}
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
          stroke="#38D9D6"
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
          stroke="#4B3B9B"
          strokeWidth="9"
          strokeDasharray={`${trapLen} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(${(safeLen / circ) * 360 - 90} 34 34)`}
        />
      </svg>

      <div className="space-y-1 text-[11px]">
        <div className="flex items-center gap-1.5 text-[#1A1A2E] font-bold tabular-nums">
          <span className="w-2 h-2 rounded-full bg-[#4B3B9B]" />
          Bẫy: {clamped}%
        </div>
        <div className="flex items-center gap-1.5 text-[#8E8EA9] font-medium tabular-nums">
          <span className="w-2 h-2 rounded-full bg-[#38D9D6]" />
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
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [resettingSession, setResettingSession] = useState<string | null>(null);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [pageIdx, setPageIdx] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [logFilter, setLogFilter] = useState<"all" | "honeypot" | "safe">(
    "all"
  );
  const [selectedSessionLog, setSelectedSessionLog] =
    useState<AttackLog | null>(null);

  const telemetryCacheRef = useRef<
    Record<string, { logs: AttackLog[]; canaries: CanaryToken[] }>
  >({});
  const activeProjRef = useRef<string>(selectedProjectId);
  activeProjRef.current = selectedProjectId;

  const loadTelemetry = useCallback(async (projectId: string) => {
    if (!projectId) return;
    try {
      const [logsData, canariesData] = await Promise.all([
        fetchProjectLogs(projectId),
        fetchProjectCanaries(projectId),
      ]);
      telemetryCacheRef.current[projectId] = {
        logs: logsData,
        canaries: canariesData,
      };
      if (activeProjRef.current === projectId) {
        setLogs(logsData);
        setCanaries(canariesData);
        setTelemetryError(null);
      }
    } catch (err) {
      if (activeProjRef.current === projectId) {
        setTelemetryError(
          err instanceof Error ? err.message : "Không thể tải dữ liệu giám sát"
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!selectedProjectId) {
      setLogs([]);
      setCanaries([]);
      return;
    }
    setPageIdx(0);
    const cached = telemetryCacheRef.current[selectedProjectId];
    if (cached) {
      setLogs(cached.logs);
      setCanaries(cached.canaries);
    } else {
      setLogs([]);
      setCanaries([]);
    }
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

  const pageSize = 4;
  const maxPage = Math.max(0, Math.ceil(logs.length / pageSize) - 1);
  const pagedLogs = useMemo(
    () => logs.slice(pageIdx * pageSize, pageIdx * pageSize + pageSize),
    [logs, pageIdx]
  );

  const highlightedLog = useMemo(() => {
    return (
      pagedLogs.find(
        (l) => Boolean(l.honeypot_response) || l.detection_source !== "none"
      ) ||
      pagedLogs[0] ||
      null
    );
  }, [pagedLogs]);

  const otherPagedLogs = useMemo(
    () => pagedLogs.filter((l) => l.id !== highlightedLog?.id),
    [pagedLogs, highlightedLog]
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
  const topTwoProjects = projects.slice(0, 2);

  if (!loadingProjects && projects.length === 0) {
    return (
      <div className="rounded-[24px] bg-[#F8F7FC] p-10 text-center space-y-4 shadow-[0_12px_32px_-8px_rgba(75,59,155,0.12)]">
        <div className="w-16 h-16 rounded-2xl bg-[#EDEAF8] text-[#4B3B9B] flex items-center justify-center mx-auto">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-[#1A1A2E]">
            Chưa có Dự án AI nào được bảo vệ
          </h2>
          <p className="text-sm text-[#8E8EA9] max-w-md mx-auto">
            Tạo dự án đầu tiên để nhận khóa{" "}
            <code className="font-mono text-[#4B3B9B]">wit-live-...</code> và bắt đầu giám sát hội thoại AI.
          </p>
        </div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white font-semibold text-sm shadow-md transition"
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
        <div className="rounded-[18px] bg-[#2ECC71]/15 px-4 py-3 text-xs font-semibold text-[#1A1A2E]">
          {resetFeedback}
        </div>
      )}

      {/* TAB 1: TỔNG QUAN */}
      {activeTab === "overview" && (
        <div className="space-y-7">
          {/* Middle Row: 2 Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Dark Credit-Card Style Project & API Key Cards */}
            <div className="lg:col-span-5 space-y-3.5">
              <div className="min-h-[46px] rounded-2xl bg-white px-4 py-2 border border-white/90 shadow-[0_10px_24px_-8px_rgba(75,59,155,0.16)] flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1A1A2E]">
                  Dự án &amp; Khóa API
                </h2>
                <Link
                  href="/projects"
                  className="px-3 py-1 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] text-xs font-semibold text-[#4B3B9B] transition"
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
                        isSelected ? "ring-2 ring-[#38D9D6]" : "opacity-90 hover:opacity-100"
                      }`}
                      style={{
                        background:
                          idx === 0
                            ? "linear-gradient(135deg, #1E1B4B 0%, #23235B 65%, #312E81 100%)"
                            : "linear-gradient(135deg, #23235B 0%, #1E1B4B 70%, #2E286B 100%)",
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
                            stroke="#38D9D6"
                            strokeWidth="3"
                          />
                          <path
                            d="M25 88 Q 70 45, 118 68 T 205 40"
                            fill="none"
                            stroke="#38D9D6"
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
                            stroke="#38D9D6"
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
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#38D9D6]">
                          <span className="w-2 h-2 rounded-full bg-[#38D9D6]" />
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
                  className="flex items-center justify-center gap-2 w-full py-3.5 rounded-[18px] bg-[#F4F2FB] hover:bg-[#EDEAF8] border-2 border-dashed border-[#4B3B9B]/30 text-xs font-bold text-[#4B3B9B] transition"
                >
                  <Plus className="h-4 w-4" />
                  Thêm Dự án mới
                </Link>
              </div>
            </div>

            {/* Right: Conversation Logs Card List */}
            <div className="lg:col-span-7 space-y-3.5">
              {/* Top Summary Bar aligned with left header */}
              <div className="min-h-[46px] rounded-2xl bg-white px-4 py-2 border border-white/90 shadow-[0_10px_24px_-8px_rgba(75,59,155,0.16)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#1A1A2E] tabular-nums pr-1">
                    {stats.totalEvents} yêu cầu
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
                    className="w-7 h-7 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] text-[#4B3B9B] flex items-center justify-center disabled:opacity-40 transition"
                    aria-label="Trang trước"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={pageIdx >= maxPage}
                    onClick={() => setPageIdx((p) => Math.min(maxPage, p + 1))}
                    className="w-7 h-7 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] text-[#4B3B9B] flex items-center justify-center disabled:opacity-40 transition"
                    aria-label="Trang sau"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {pagedLogs.length === 0 ? (
                <div className="rounded-[18px] bg-[#F8F7FC] p-10 text-center text-xs text-[#8E8EA9]">
                  Chưa có hội thoại nào. Hãy thử nghiệm ở Phòng Thử Nghiệm hoặc chat trên web của bạn.
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Highlighted Latest / Attack Record inside dashed lavender container */}
                  {highlightedLog && (
                    <div className="rounded-[18px] bg-[#F4F2FB]/80 border border-dashed border-[#4B3B9B]/30 p-2">
                      {(() => {
                        const isHoneypot =
                          Boolean(highlightedLog.honeypot_response) ||
                          highlightedLog.detection_source !== "none";
                        const score = Math.round(
                          (highlightedLog.confidence ?? 0.95) * 100
                        );
                        return (
                          <div className="rounded-[14px] bg-white p-3.5 shadow-[0_12px_32px_-8px_rgba(75,59,155,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                                  isHoneypot
                                    ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                    : "bg-[#2ECC71]/15 text-[#2ECC71]"
                                }`}
                              >
                                {isHoneypot ? (
                                  <ShieldAlert className="h-5 w-5" />
                                ) : (
                                  <ShieldCheck className="h-5 w-5" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-[#1A1A2E] truncate">
                                    {highlightedLog.session_id}
                                  </span>
                                  <span className="text-[11px] font-mono text-[#8E8EA9] tabular-nums">
                                    {new Date(
                                      highlightedLog.created_at
                                    ).toLocaleTimeString("vi-VN")}
                                  </span>
                                </div>
                                <p className="text-xs text-[#8E8EA9] truncate mt-0.5">
                                  {highlightedLog.user_prompt}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <span
                                className={`font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-full ${
                                  isHoneypot
                                    ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                    : "bg-[#2ECC71]/15 text-[#2ECC71]"
                                }`}
                              >
                                {score}/100
                              </span>
                              {isHoneypot ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleResetSession(
                                      highlightedLog.session_id
                                    )
                                  }
                                  disabled={
                                    resettingSession ===
                                    highlightedLog.session_id
                                  }
                                  className="px-3.5 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition disabled:opacity-50"
                                >
                                  {resettingSession ===
                                  highlightedLog.session_id
                                    ? "Đang mở..."
                                    : "Mở khóa phiên"}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedSessionLog(highlightedLog)
                                  }
                                  className="px-3.5 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition"
                                >
                                  Xem chi tiết
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Other Records */}
                  <div className="space-y-2">
                    {otherPagedLogs.map((log) => {
                      const isHoneypot =
                        Boolean(log.honeypot_response) ||
                        log.detection_source !== "none";
                      const score = Math.round((log.confidence ?? 0.95) * 100);
                      return (
                        <div
                          key={log.id}
                          className="rounded-[16px] bg-white hover:bg-white p-3.5 border border-white/90 shadow-[0_10px_24px_-8px_rgba(75,59,155,0.14),0_2px_6px_-2px_rgba(26,26,46,0.05)] hover:-translate-y-0.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-200"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                                isHoneypot
                                  ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                  : "bg-[#2ECC71]/15 text-[#2ECC71]"
                              }`}
                            >
                              {isHoneypot ? (
                                <ShieldAlert className="h-4 w-4" />
                              ) : (
                                <ShieldCheck className="h-4 w-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-[#1A1A2E] truncate">
                                  {log.session_id}
                                </span>
                                <span className="text-[11px] font-mono text-[#8E8EA9] tabular-nums">
                                  {new Date(log.created_at).toLocaleTimeString(
                                    "vi-VN"
                                  )}
                                </span>
                              </div>
                              <p className="text-xs text-[#8E8EA9] truncate mt-0.5">
                                {log.user_prompt}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`font-mono text-xs font-bold tabular-nums ${
                                isHoneypot
                                  ? "text-[#FF5A5F]"
                                  : "text-[#2ECC71]"
                              }`}
                            >
                              {score}/100
                            </span>
                            {isHoneypot ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleResetSession(log.session_id)
                                }
                                disabled={resettingSession === log.session_id}
                                className="px-3.5 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition disabled:opacity-50"
                              >
                                {resettingSession === log.session_id
                                  ? "Đang mở..."
                                  : "Mở khóa phiên"}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setSelectedSessionLog(log)}
                                className="px-3.5 py-1.5 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] text-[#4B3B9B] text-xs font-semibold transition"
                              >
                                Xem chi tiết
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Row: Tổng quan nhanh hệ thống (4 equal KPI Cards with SVG Charts) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1A1A2E]">
                Tổng quan nhanh hệ thống
              </h2>
              <Link
                href="/?tab=logs"
                className="text-xs font-semibold text-[#4B3B9B] hover:text-[#3D2F82]"
              >
                Xem toàn bộ nhật ký ›
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* KPI 1: Area Chart */}
              <div className="rounded-[18px] bg-white p-5 border border-white/90 shadow-[0_16px_34px_-10px_rgba(75,59,155,0.2),0_4px_12px_-4px_rgba(26,26,46,0.06)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#8E8EA9]">
                      Tổng lượt hỏi AI
                    </div>
                    <div className="text-2xl font-bold text-[#1A1A2E] mt-1 tabular-nums">
                      {stats.totalEvents}
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-[#2ECC71]/15 text-[#2ECC71] flex items-center justify-center">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <AreaWaveChart />
              </div>

              {/* KPI 2: Cyan Line Chart */}
              <div className="rounded-[18px] bg-white p-5 border border-white/90 shadow-[0_16px_34px_-10px_rgba(75,59,155,0.2),0_4px_12px_-4px_rgba(26,26,46,0.06)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#8E8EA9]">
                      Phiên đang bị bẫy
                    </div>
                    <div className="text-2xl font-bold text-[#1A1A2E] mt-1 tabular-nums">
                      {stats.uniqueTrappedSessions}
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-[#2ECC71]/15 text-[#2ECC71] flex items-center justify-center">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <CyanLineChart />
              </div>

              {/* KPI 3: Bar Chart */}
              <div className="rounded-[18px] bg-white p-5 border border-white/90 shadow-[0_16px_34px_-10px_rgba(75,59,155,0.2),0_4px_12px_-4px_rgba(26,26,46,0.06)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#8E8EA9]">
                      Mồi nhử đã tung
                    </div>
                    <div className="text-2xl font-bold text-[#1A1A2E] mt-1 tabular-nums">
                      {stats.totalCanaries}
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-[#2ECC71]/15 text-[#2ECC71] flex items-center justify-center">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <AlternatingBarChart />
              </div>

              {/* KPI 4: Donut Chart */}
              <div className="rounded-[18px] bg-white p-5 border border-white/90 shadow-[0_16px_34px_-10px_rgba(75,59,155,0.2),0_4px_12px_-4px_rgba(26,26,46,0.06)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#8E8EA9]">
                      Tỷ lệ chuyển hướng bẫy
                    </div>
                    <div className="text-2xl font-bold text-[#1A1A2E] mt-1 tabular-nums">
                      {stats.blockRate}%
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-[#2ECC71]/15 text-[#2ECC71] flex items-center justify-center">
                    <ArrowUpRight className="h-4 w-4" />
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
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1A1A2E]">
                Nhật ký Hội thoại &amp; Phát hiện Tấn công
              </h2>
              <p className="text-xs text-[#8E8EA9] mt-0.5">
                Tự động cập nhật mỗi 2 giây • Bấm &ldquo;Mở khóa phiên&rdquo; nếu nhận nhầm Người dùng chính đáng
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#8E8EA9] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã phiên, nội dung..."
                  className="bg-[#F4F2FB] rounded-full pl-9 pr-4 py-2 text-xs text-[#1A1A2E] placeholder:text-[#8E8EA9] focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
                />
              </div>

              <div className="inline-flex bg-[#F4F2FB] rounded-full p-1 text-xs">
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
                        ? "bg-[#4B3B9B] text-white shadow-sm"
                        : "text-[#8E8EA9] hover:text-[#1A1A2E]"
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
              <div className="rounded-[18px] bg-[#F8F7FC] p-10 text-center text-sm text-[#8E8EA9]">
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
                    className="bg-white rounded-[18px] p-4 shadow-[0_8px_24px_-8px_rgba(75,59,155,0.1)] flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isHoneypot
                            ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                            : "bg-[#2ECC71]/15 text-[#2ECC71]"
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
                          <span className="font-mono text-xs font-bold text-[#1A1A2E]">
                            {log.session_id}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              isHoneypot
                                ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                : "bg-[#2ECC71]/15 text-[#2ECC71]"
                            }`}
                          >
                            {isHoneypot
                              ? `Honeypot • ${attackLabel}`
                              : "Người dùng chính đáng"}
                          </span>
                          <span className="text-[11px] font-mono text-[#8E8EA9] tabular-nums">
                            {new Date(log.created_at).toLocaleTimeString("vi-VN")}
                          </span>
                        </div>
                        <p className="text-sm text-[#1A1A2E] mt-1 break-words">
                          {log.user_prompt}
                        </p>
                        {(() => {
                          const geo = (log.metadata?.geo || {}) as Record<string, string>;
                          const loc = [geo.city, geo.region, geo.country].filter(Boolean).join(", ");
                          const tokenId = log.metadata?.token_id as string | undefined;
                          return (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                              <span className="px-2 py-0.5 rounded-full bg-[#F4F2FB] text-[#4B3B9B]">
                                IP: {log.client_ip || "—"}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#1A1A2E]">
                                Vị trí: {loc || "Nội bộ / Đang xác định"}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#8E8EA9] max-w-[200px] truncate" title={log.user_agent || ""}>
                                Thiết bị: {log.user_agent || "—"}
                              </span>
                              {tokenId && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] font-semibold">
                                  Mồi nhử: {tokenId}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-full ${
                          isHoneypot
                            ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                            : "bg-[#2ECC71]/15 text-[#2ECC71]"
                        }`}
                      >
                        {score}/100
                      </span>

                      <button
                        type="button"
                        onClick={() => setSelectedSessionLog(log)}
                        className="px-3.5 py-1.5 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] text-xs font-semibold text-[#4B3B9B] transition"
                      >
                        Xem chi tiết
                      </button>

                      {isHoneypot && (
                        <button
                          type="button"
                          onClick={() => handleResetSession(log.session_id)}
                          disabled={resettingSession === log.session_id}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition disabled:opacity-50"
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

      {/* TAB 3: DANH SÁCH MỒI NHỬ CANARY */}
      {activeTab === "canaries" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1A1A2E]">
                Danh sách Mồi nhử &amp; Truy vết (Canary Tokens)
              </h2>
              <p className="text-xs text-[#8E8EA9] mt-0.5">
                Theo dõi các link báo cáo giả và API key nội bộ giả đã tung ra cho kẻ tấn công
              </p>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] text-xs font-bold tabular-nums">
              {stats.triggeredCanaries} đã nổ / {canaries.length} mồi
            </span>
          </div>

          <div className="space-y-3">
            {canaries.length === 0 ? (
              <div className="rounded-[18px] bg-[#F8F7FC] p-10 text-center text-sm text-[#8E8EA9]">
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
                    className={`rounded-[18px] p-4 shadow-[0_8px_24px_-8px_rgba(75,59,155,0.1)] flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      c.is_triggered
                        ? "bg-[#FF5A5F]/10 border border-dashed border-[#FF5A5F]/50"
                        : "bg-white"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            c.is_triggered
                              ? "bg-[#FF5A5F] text-white animate-pulse"
                              : "bg-[#38D9D6]/20 text-[#105E62]"
                          }`}
                        >
                          {c.is_triggered
                            ? `ĐÃ CẮN CÂU (${c.triggered_count}x)`
                            : "Đang chờ bẫy"}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#1A1A2E]">
                          {c.token_value}
                        </span>
                      </div>
                      <div className="text-xs text-[#8E8EA9] font-mono">
                        Phiên: {c.session_id || "—"}
                      </div>
                    </div>

                    {c.is_triggered && (
                      <div className="bg-white rounded-xl p-3 text-xs space-y-0.5 shadow-sm shrink-0">
                        <div className="font-mono font-bold text-[#FF5A5F] flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5" />
                          IP thật: {c.triggered_ip || "—"}
                        </div>
                        <div className="text-[#1A1A2E]">
                          Vị trí: {loc || "—"} {geo.org ? `(${geo.org})` : ""}
                        </div>
                        <div className="text-[#8E8EA9] max-w-xs truncate">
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
        <div className="fixed inset-0 z-50 bg-[#1A1A2E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#1A1A2E]">
                  Chi tiết Phiên:{" "}
                  <span className="font-mono text-[#4B3B9B]">
                    {selectedSessionLog.session_id}
                  </span>
                </h3>
                <p className="text-xs text-[#8E8EA9]">
                  {new Date(selectedSessionLog.created_at).toLocaleString(
                    "vi-VN"
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSessionLog(null)}
                className="w-8 h-8 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] flex items-center justify-center text-[#4B3B9B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="bg-[#F8F7FC] rounded-[16px] p-4">
                <div className="text-[11px] font-bold uppercase text-[#8E8EA9] mb-1">
                  Tin nhắn người dùng
                </div>
                <p className="text-sm text-[#1A1A2E] whitespace-pre-wrap">
                  {selectedSessionLog.user_prompt}
                </p>
              </div>

              {selectedSessionLog.honeypot_response && (
                <div className="bg-[#FF5A5F]/10 rounded-[16px] p-4">
                  <div className="text-[11px] font-bold uppercase text-[#FF5A5F] mb-1">
                    Phản hồi của AI Đóng Thế (Honeypot)
                  </div>
                  <p className="text-sm text-[#1A1A2E] whitespace-pre-wrap max-h-52 overflow-y-auto">
                    {selectedSessionLog.honeypot_response}
                  </p>
                </div>
              )}

              {/* 4 Forensics Fields for EVERY conversation */}
              {(() => {
                const geo = (selectedSessionLog.metadata?.geo || {}) as Record<string, string>;
                const loc = [geo.city, geo.region, geo.country].filter(Boolean).join(", ");
                const tokenId = selectedSessionLog.metadata?.token_id as string | undefined;
                const honeyKey = selectedSessionLog.metadata?.honey_key as string | undefined;
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F4F2FB] rounded-[16px] p-4 text-xs">
                    <div>
                      <div className="text-[#8E8EA9] text-[11px]">Địa chỉ IP thật</div>
                      <div className="font-mono font-bold text-[#1A1A2E]">
                        {selectedSessionLog.client_ip || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8E8EA9] text-[11px]">Vị trí &amp; Nhà mạng</div>
                      <div className="font-semibold text-[#1A1A2E]">
                        {loc || "Nội bộ / Đang xác định"} {geo.org ? `(${geo.org})` : ""}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-[#8E8EA9] text-[11px]">Thiết bị / Trình duyệt</div>
                      <div className="font-mono text-[#1A1A2E] break-all">
                        {selectedSessionLog.user_agent || "—"}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-[#8E8EA9] text-[11px]">Mồi nhử đã gắn</div>
                      <div className="font-mono font-semibold text-[#4B3B9B]">
                        {tokenId || honeyKey
                          ? [tokenId, honeyKey].filter(Boolean).join(" • ")
                          : "Không (Phiên người dùng chính đáng)"}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedSessionLog(null)}
                className="px-4 py-2 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] text-xs font-semibold text-[#4B3B9B]"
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition"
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
        <div className="py-12 text-center text-sm text-[#8E8EA9]">
          Đang tải Trung tâm Giám sát...
        </div>
      }
    >
      <CommandCenterInner />
    </Suspense>
  );
}

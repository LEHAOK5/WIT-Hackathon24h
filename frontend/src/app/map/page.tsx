"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Crosshair,
  FolderKanban,
  Globe,
  MapPin,
  MessageSquareText,
  Radar,
  RefreshCw,
  RotateCcw,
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
import { AttackLog, CanaryToken, GeoInfo } from "@/lib/types";
import { usePortal } from "@/components/PortalContext";

type DangerLevel = "CRITICAL" | "WARNING" | "SAFE";

interface EnrichedCanary extends CanaryToken {
  projectName: string;
}

interface EnrichedLog extends AttackLog {
  projectName: string;
}

interface SessionMapPoint {
  key: string; // `${project_id}::${session_id}`
  projectId: string;
  projectName: string;
  sessionId: string;
  dangerLevel: DangerLevel;
  ip: string;
  geo: GeoInfo;
  userAgent: string;
  canaryValues: string[];
  triggeredCount: number;
  lastActivityAt: string;
  logs: EnrichedLog[];
  x: number;
  y: number;
}

const DANGER_META: Record<
  DangerLevel,
  {
    label: string;
    color: string;
    badgeBg: string;
    badgeText: string;
    priority: number;
  }
> = {
  CRITICAL: {
    label: "Nguy hiểm cao (Cắn mồi)",
    color: "#FF5A5F",
    badgeBg: "bg-[#FF5A5F]",
    badgeText: "text-white",
    priority: 3,
  },
  WARNING: {
    label: "Cảnh báo (Sập bẫy)",
    color: "#F59E0B",
    badgeBg: "bg-[#F59E0B]/15",
    badgeText: "text-[#B45309]",
    priority: 2,
  },
  SAFE: {
    label: "Người dùng chính đáng",
    color: "#2ECC71",
    badgeBg: "bg-[#2ECC71]/15",
    badgeText: "text-[#15803D]",
    priority: 1,
  },
};

function projectLatLonToSvg(loc?: string): { x: number; y: number } {
  if (!loc || !loc.includes(",")) {
    return { x: 360, y: 170 };
  }
  const [latStr, lonStr] = loc.split(",");
  const lat = parseFloat(latStr);
  const lon = parseFloat(lonStr);
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return { x: 360, y: 170 };
  }
  const x = Math.max(80, Math.min(580, ((lon + 180) / 360) * 720));
  const y = Math.max(40, Math.min(290, ((90 - lat) / 180) * 340));
  return { x, y };
}

export default function AttackerMapPage() {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    refreshProjects,
  } = usePortal();
  const [allCanaries, setAllCanaries] = useState<EnrichedCanary[]>([]);
  const [allLogs, setAllLogs] = useState<EnrichedLog[]>([]);
  const [filterProjectId, setFilterProjectId] = useState<string>(
    selectedProjectId || "all"
  );
  const [dangerFilter, setDangerFilter] = useState<"ALL" | DangerLevel>("ALL");
  const [selectedSessionKey, setSelectedSessionKey] = useState<string | null>(
    null
  );
  const [conversationModalKey, setConversationModalKey] = useState<
    string | null
  >(null);
  const [expandedProjects, setExpandedProjects] = useState<
    Record<string, boolean>
  >({});
  const [resettingSession, setResettingSession] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  useEffect(() => {
    if (selectedProjectId) {
      setFilterProjectId(selectedProjectId);
      setSelectedSessionKey(null);
    }
  }, [selectedProjectId]);

  const loadAllData = useCallback(async () => {
    if (projects.length === 0) {
      setAllCanaries([]);
      setAllLogs([]);
      setLoading(false);
      return;
    }
    try {
      const targetProjects =
        filterProjectId !== "all"
          ? projects.filter((p) => p.id === filterProjectId)
          : projects;

      const settled = await Promise.allSettled(
        targetProjects.map(async (proj) => {
          const [canaryList, logList] = await Promise.all([
            fetchProjectCanaries(proj.id, 500),
            fetchProjectLogs(proj.id, 500),
          ]);
          return {
            canaries: canaryList.map((c) => ({ ...c, projectName: proj.name })),
            logs: logList.map((l) => ({ ...l, projectName: proj.name })),
          };
        })
      );

      const fulfilled = settled
        .filter(
          (
            r
          ): r is PromiseFulfilledResult<{
            canaries: EnrichedCanary[];
            logs: EnrichedLog[];
          }> => r.status === "fulfilled"
        )
        .map((r) => r.value);

      setAllCanaries(fulfilled.flatMap((r) => r.canaries));
      setAllLogs(
        fulfilled
          .flatMap((r) => r.logs)
          .sort(
            (a, b) =>
              new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          )
      );
      setLastUpdated(new Date().toLocaleTimeString("vi-VN"));
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [projects, filterProjectId]);

  useEffect(() => {
    loadAllData();
    const timer = setInterval(loadAllData, 2000);
    return () => clearInterval(timer);
  }, [loadAllData]);

  useEffect(() => {
    const projTimer = setInterval(() => {
      refreshProjects();
    }, 10000);
    return () => clearInterval(projTimer);
  }, [refreshProjects]);

  // Aggregate ALL conversation sessions across projects with full forensics + danger level
  const allSessionPoints = useMemo<SessionMapPoint[]>(() => {
    const map: Record<
      string,
      {
        projectId: string;
        projectName: string;
        sessionId: string;
        logs: EnrichedLog[];
        canaries: EnrichedCanary[];
      }
    > = {};

    for (const log of allLogs) {
      if (filterProjectId !== "all" && log.project_id !== filterProjectId) {
        continue;
      }
      const key = `${log.project_id}::${log.session_id}`;
      if (!map[key]) {
        map[key] = {
          projectId: log.project_id,
          projectName: log.projectName,
          sessionId: log.session_id,
          logs: [],
          canaries: [],
        };
      }
      map[key].logs.push(log);
    }

    for (const c of allCanaries) {
      if (filterProjectId !== "all" && c.project_id !== filterProjectId) {
        continue;
      }
      const sid = c.session_id || "unknown";
      const key = `${c.project_id}::${sid}`;
      if (!map[key]) {
        map[key] = {
          projectId: c.project_id,
          projectName: c.projectName,
          sessionId: sid,
          logs: [],
          canaries: [],
        };
      }
      map[key].canaries.push(c);
    }

    const rawPoints = Object.entries(map).map(([key, group]) => {
      const triggeredCanaries = group.canaries.filter((c) => c.is_triggered);
      const hasHoneypot = group.logs.some(
        (l) => Boolean(l.honeypot_response) || l.detection_source !== "none"
      );

      let dangerLevel: DangerLevel = "SAFE";
      if (triggeredCanaries.length > 0) {
        dangerLevel = "CRITICAL";
      } else if (hasHoneypot) {
        dangerLevel = "WARNING";
      }

      const latestLog = group.logs[group.logs.length - 1];
      const latestCanary = triggeredCanaries[0] || group.canaries[0];
      const logGeo = (latestLog?.metadata?.geo || {}) as GeoInfo;
      const canaryGeo = (latestCanary?.geo_info || {}) as GeoInfo;
      const geo: GeoInfo = canaryGeo.loc || canaryGeo.city ? canaryGeo : logGeo;

      const ip =
        latestCanary?.triggered_ip ||
        latestLog?.client_ip ||
        (latestLog?.metadata?.ip as string) ||
        "unknown";

      const userAgent =
        latestCanary?.triggered_user_agent ||
        latestLog?.user_agent ||
        "unknown";

      const canaryValues = Array.from(
        new Set(group.canaries.map((c) => c.token_value))
      );
      const triggeredCount = triggeredCanaries.reduce(
        (sum, c) => sum + (c.triggered_count || 1),
        0
      );

      const lastActivityAt =
        latestCanary?.last_triggered_at ||
        latestLog?.created_at ||
        latestCanary?.created_at ||
        new Date().toISOString();

      return {
        key,
        projectId: group.projectId,
        projectName: group.projectName,
        sessionId: group.sessionId,
        dangerLevel,
        ip,
        geo,
        userAgent,
        canaryValues,
        triggeredCount,
        lastActivityAt,
        logs: group.logs,
      };
    });

    // Sort by danger priority (CRITICAL -> WARNING -> SAFE) then recency
    rawPoints.sort((a, b) => {
      const pDiff =
        DANGER_META[b.dangerLevel].priority -
        DANGER_META[a.dangerLevel].priority;
      if (pDiff !== 0) return pDiff;
      return (
        new Date(b.lastActivityAt).getTime() -
        new Date(a.lastActivityAt).getTime()
      );
    });

    // Apply danger filter
    const filtered = rawPoints.filter((pt) =>
      dangerFilter === "ALL" ? true : pt.dangerLevel === dangerFilter
    );

    // Spread markers with 2D collision-avoidance so NO two pills ever overlap
    const placed: Array<{ x: number; y: number }> = [];
    return filtered.map((pt, index) => {
      const base = projectLatLonToSvg(pt.geo.loc);
      let x = base.x;
      let y = base.y;

      const collides = (cx: number, cy: number) =>
        placed.some(
          (p) => Math.abs(p.x - cx) < 150 && Math.abs(p.y - cy) < 38
        );

      if (collides(x, y)) {
        let found = false;
        for (let step = 1; step <= 40; step++) {
          const angle = (step + index) * 2.39996;
          const rx = 65 + step * 14;
          const ry = 36 + step * 9;
          const tx = Math.max(70, Math.min(560, base.x + Math.cos(angle) * rx));
          const ty = Math.max(32, Math.min(308, base.y + Math.sin(angle) * ry));
          if (!collides(tx, ty)) {
            x = tx;
            y = ty;
            found = true;
            break;
          }
        }
        if (!found) {
          const col = index % 4;
          const row = Math.floor(index / 4);
          x = 80 + col * 160;
          y = 40 + (row % 7) * 44;
        }
      }

      placed.push({ x, y });
      return { ...pt, x, y };
    });
  }, [allLogs, allCanaries, filterProjectId, dangerFilter]);

  const counts = useMemo(() => {
    // Count across current project filter before dangerFilter
    const base = { CRITICAL: 0, WARNING: 0, SAFE: 0 };
    const seen: Record<string, DangerLevel> = {};
    for (const log of allLogs) {
      if (filterProjectId !== "all" && log.project_id !== filterProjectId) continue;
      const k = `${log.project_id}::${log.session_id}`;
      const isTrap = Boolean(log.honeypot_response) || log.detection_source !== "none";
      if (!seen[k]) seen[k] = isTrap ? "WARNING" : "SAFE";
      else if (isTrap && seen[k] === "SAFE") seen[k] = "WARNING";
    }
    for (const c of allCanaries) {
      if (filterProjectId !== "all" && c.project_id !== filterProjectId) continue;
      const k = `${c.project_id}::${c.session_id || "unknown"}`;
      if (c.is_triggered) seen[k] = "CRITICAL";
      else if (!seen[k]) seen[k] = "WARNING";
    }
    Object.values(seen).forEach((lvl) => {
      base[lvl] += 1;
    });
    return base;
  }, [allLogs, allCanaries, filterProjectId]);

  const selectedSession = useMemo(
    () =>
      allSessionPoints.find((s) => s.key === selectedSessionKey) ||
      allSessionPoints[0] ||
      null,
    [allSessionPoints, selectedSessionKey]
  );

  const modalSession = useMemo(
    () => allSessionPoints.find((s) => s.key === conversationModalKey) || null,
    [allSessionPoints, conversationModalKey]
  );

  const handleResetSession = async (projectId: string, sessionId: string) => {
    setResettingSession(sessionId);
    try {
      await resetSession(projectId, sessionId);
      await loadAllData();
      setConversationModalKey(null);
    } catch {
      // Ignore
    } finally {
      setResettingSession(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2">
            <Radar className="h-5 w-5 text-[#1565C0]" />
            Bản đồ Quét Phiên Hội thoại &amp; Mức độ Nguy hiểm
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Mọi phiên hội thoại đều thu thập đầy đủ IP thật, Vị trí GeoIP, Thiết bị &amp; Mồi nhử theo mức độ rủi ro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white shadow-[0_6px_18px_-6px_rgba(21,101,192,0.18)] text-xs font-semibold text-[#0F172A] tabular-nums">
            <RefreshCw className="h-3.5 w-3.5 text-[#29B6F6] animate-spin" />
            Quét 2s{lastUpdated ? ` • ${lastUpdated}` : ""}
          </span>

          <select
            value={filterProjectId}
            onChange={(e) => {
              const val = e.target.value;
              setFilterProjectId(val);
              setSelectedSessionKey(null);
              if (val !== "all") {
                setSelectedProjectId(val);
              }
            }}
            className="bg-white rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0F172A] shadow-[0_6px_18px_-6px_rgba(21,101,192,0.18)] focus:outline-none focus:ring-2 focus:ring-[#1565C0]"
          >
            <option value="all">Tất cả Dự án ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Danger Level Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDangerFilter("ALL")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition shadow-sm ${
            dangerFilter === "ALL"
              ? "bg-[#1565C0] text-white"
              : "bg-white text-[#0F172A] hover:bg-[#F4F8FD]"
          }`}
        >
          Tất cả phiên ({counts.CRITICAL + counts.WARNING + counts.SAFE})
        </button>
        <button
          type="button"
          onClick={() => setDangerFilter("CRITICAL")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition shadow-sm ${
            dangerFilter === "CRITICAL"
              ? "bg-[#FF5A5F] text-white"
              : "bg-white text-[#FF5A5F] hover:bg-[#FF5A5F]/10"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-current" />
          Nguy hiểm cao ({counts.CRITICAL})
        </button>
        <button
          type="button"
          onClick={() => setDangerFilter("WARNING")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition shadow-sm ${
            dangerFilter === "WARNING"
              ? "bg-[#F59E0B] text-white"
              : "bg-white text-[#B45309] hover:bg-[#F59E0B]/10"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
          Sập bẫy ({counts.WARNING})
        </button>
        <button
          type="button"
          onClick={() => setDangerFilter("SAFE")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition shadow-sm ${
            dangerFilter === "SAFE"
              ? "bg-[#2ECC71] text-white"
              : "bg-white text-[#15803D] hover:bg-[#2ECC71]/10"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#2ECC71]" />
          Người dùng chính đáng ({counts.SAFE})
        </button>
      </div>

      {/* 3D Radar Map Card */}
      <div className="rounded-[22px] bg-gradient-to-br from-[#0F172A] via-[#1565C0] to-[#312E81] p-5 sm:p-6 text-white shadow-[0_20px_44px_-12px_rgba(30,27,75,0.45)] border border-white/10 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 relative z-10">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Crosshair className="h-4 w-4 text-[#29B6F6]" />
            </span>
            <div>
              <div className="text-sm font-bold">
                Radar Theo dõi Theo Phiên &amp; Mức độ Nguy hiểm
              </div>
              <div className="text-[11px] text-white/65 tabular-nums">
                Đang hiển thị {allSessionPoints.length} phiên hội thoại
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[#FF5A5F] font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A5F]" />
              Cắn mồi
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#F59E0B] font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
              Sập bẫy
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#2ECC71] font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2ECC71]" />
              Chính đáng
            </span>
          </div>
        </div>

        {/* SVG World Grid & Session Markers */}
        <div className="relative rounded-2xl bg-[#141236]/75 border border-white/10 overflow-hidden">
          <svg
            viewBox="0 0 720 340"
            className="w-full h-72 sm:h-80"
            aria-label="Bản đồ quét phiên hội thoại"
          >
            {[85, 170, 255].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2="720"
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 4"
              />
            ))}
            {[180, 360, 540].map((x) => (
              <line
                key={x}
                x1={x}
                y1="0"
                x2={x}
                y2="340"
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 4"
              />
            ))}

            {[
              [130, 100], [155, 90], [180, 115], [150, 140], [190, 160], [210, 210], [225, 245],
              [345, 80], [370, 75], [395, 90], [365, 110], [375, 165], [400, 195], [390, 235],
              [455, 85], [495, 80], [540, 95], [580, 105], [520, 135], [555, 160], [570, 190], [595, 210], [615, 260],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="3.2"
                fill="#29B6F6"
                fillOpacity="0.2"
              />
            ))}

            {allSessionPoints.map((pt) => {
              const isSelected = selectedSession?.key === pt.key;
              const markerColor = DANGER_META[pt.dangerLevel].color;
              const labelText =
                pt.sessionId.length > 16
                  ? `${pt.sessionId.slice(0, 15)}…`
                  : pt.sessionId;
              const pillWidth = Math.max(88, labelText.length * 6.4 + 16);
              const pillX =
                pt.x + 12 + pillWidth > 710
                  ? pt.x - 12 - pillWidth
                  : pt.x + 12;

              return (
                <g
                  key={pt.key}
                  onClick={() => setSelectedSessionKey(pt.key)}
                  className="cursor-pointer"
                >
                  {pt.dangerLevel !== "SAFE" && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? "18" : "13"}
                      fill={markerColor}
                      fillOpacity="0.22"
                      className="animate-ping"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? "11" : "8"}
                    fill="none"
                    stroke={isSelected ? "#29B6F6" : markerColor}
                    strokeWidth="1.8"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5"
                    fill={isSelected ? "#29B6F6" : markerColor}
                  />

                  <rect
                    x={pillX}
                    y={pt.y - 11}
                    width={pillWidth}
                    height="22"
                    rx="11"
                    fill={isSelected ? "#29B6F6" : "#0F172A"}
                    fillOpacity="0.92"
                    stroke={markerColor}
                    strokeOpacity="0.7"
                    strokeWidth="1"
                  />
                  <text
                    x={pillX + pillWidth / 2}
                    y={pt.y + 3.5}
                    textAnchor="middle"
                    fill={isSelected ? "#141236" : "#FFFFFF"}
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {labelText}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Session Details Bar */}
        {selectedSession && (
          <div className="mt-4 rounded-2xl bg-white/10 backdrop-blur-md p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
              <div>
                <div className="text-white/60 text-[11px]">Dự án / Phiên</div>
                <div className="font-bold text-white truncate">
                  {selectedSession.projectName}
                </div>
                <div className="font-mono text-[#29B6F6] truncate">
                  {selectedSession.sessionId}
                </div>
              </div>
              <div>
                <div className="text-white/60 text-[11px]">Địa chỉ IP thật</div>
                <div className="font-mono font-bold text-white">
                  {selectedSession.ip}
                </div>
                <div className="text-white/70 truncate">
                  {selectedSession.geo.org || "Không rõ nhà mạng"}
                </div>
              </div>
              <div>
                <div className="text-white/60 text-[11px]">Vị trí &amp; Tọa độ</div>
                <div className="font-semibold text-white">
                  {[
                    selectedSession.geo.city,
                    selectedSession.geo.region,
                    selectedSession.geo.country,
                  ]
                    .filter(Boolean)
                    .join(", ") || "Nội bộ / Đang xác định"}
                </div>
                <div className="font-mono text-[#29B6F6]">
                  Tọa độ: {selectedSession.geo.loc || "Chưa xác định"}
                </div>
              </div>
              <div>
                <div className="text-white/60 text-[11px]">Thiết bị &amp; Mồi nhử</div>
                <div
                  className="text-white truncate"
                  title={selectedSession.userAgent}
                >
                  {selectedSession.userAgent}
                </div>
                <div className="font-mono text-white/75 truncate">
                  {selectedSession.canaryValues.length > 0
                    ? selectedSession.canaryValues.join(", ")
                    : "Không có mồi nhử"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConversationModalKey(selectedSession.key)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#29B6F6] hover:bg-[#2bc4c1] text-[#141236] font-bold text-xs shrink-0 shadow-md transition"
            >
              <MessageSquareText className="h-4 w-4" />
              Xem chi tiết cuộc hội thoại
            </button>
          </div>
        )}
      </div>

      {/* Compact Project-Grouped Accordion Session Directory */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#1565C0]" />
          Danh sách Phiên Hội thoại Gom theo Dự án
        </h3>

        {loading ? (
          <div className="rounded-[18px] bg-white p-8 text-center text-xs text-[#64748B] shadow-[0_12px_32px_-8px_rgba(21,101,192,0.12)]">
            Đang tổng hợp dữ liệu các phiên hội thoại...
          </div>
        ) : allSessionPoints.length === 0 ? (
          <div className="rounded-[18px] bg-white p-10 text-center space-y-2 shadow-[0_12px_32px_-8px_rgba(21,101,192,0.12)]">
            <ShieldAlert className="h-8 w-8 text-[#1565C0]/50 mx-auto" />
            <div className="text-sm font-bold text-[#0F172A]">
              Chưa có phiên hội thoại nào phù hợp
            </div>
            <p className="text-xs text-[#64748B]">
              Hãy thử trò chuyện ở Phòng Thử Nghiệm hoặc đổi bộ lọc dự án / mức độ nguy hiểm.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {Object.values(
              allSessionPoints.reduce<
                Record<
                  string,
                  {
                    projectId: string;
                    projectName: string;
                    sessions: SessionMapPoint[];
                  }
                >
              >((acc, pt) => {
                if (!acc[pt.projectId]) {
                  acc[pt.projectId] = {
                    projectId: pt.projectId,
                    projectName: pt.projectName,
                    sessions: [],
                  };
                }
                acc[pt.projectId].sessions.push(pt);
                return acc;
              }, {})
            ).map((projGroup, groupIdx) => {
              const isOpen =
                expandedProjects[projGroup.projectId] ?? groupIdx === 0;
              const critCount = projGroup.sessions.filter(
                (s) => s.dangerLevel === "CRITICAL"
              ).length;
              const warnCount = projGroup.sessions.filter(
                (s) => s.dangerLevel === "WARNING"
              ).length;
              const safeCount = projGroup.sessions.filter(
                (s) => s.dangerLevel === "SAFE"
              ).length;

              return (
                <div
                  key={projGroup.projectId}
                  className="rounded-[20px] bg-white border border-white/90 shadow-[0_14px_30px_-10px_rgba(21,101,192,0.16),0_4px_10px_-4px_rgba(26,26,46,0.05)] overflow-hidden"
                >
                  {/* Accordion Project Header */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedProjects((prev) => ({
                        ...prev,
                        [projGroup.projectId]: !isOpen,
                      }))
                    }
                    className="w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-[#F4F8FD] hover:bg-[#F4F8FD] transition text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#1565C0] text-white flex items-center justify-center shrink-0">
                        <FolderKanban className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0F172A] truncate">
                          {projGroup.projectName}
                        </div>
                        <div className="text-[11px] text-[#64748B] tabular-nums">
                          {projGroup.sessions.length} phiên hội thoại
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {critCount > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FF5A5F] text-white text-[10px] font-bold tabular-nums">
                          {critCount} Cắn mồi
                        </span>
                      )}
                      {warnCount > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#B45309] text-[10px] font-bold tabular-nums">
                          {warnCount} Sập bẫy
                        </span>
                      )}
                      {safeCount > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#2ECC71]/15 text-[#15803D] text-[10px] font-bold tabular-nums">
                          {safeCount} Chính đáng
                        </span>
                      )}
                      <span className="w-7 h-7 rounded-full bg-white text-[#1565C0] flex items-center justify-center shadow-sm">
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    </div>
                  </button>

                  {/* Compact Session Rows inside Project */}
                  {isOpen && (
                    <div className="divide-y divide-slate-100">
                      {projGroup.sessions.map((pt) => {
                        const meta = DANGER_META[pt.dangerLevel];
                        const loc = [pt.geo.city, pt.geo.country]
                          .filter(Boolean)
                          .join(", ");
                        const isSelected = selectedSession?.key === pt.key;
                        return (
                          <div
                            key={pt.key}
                            onClick={() => setSelectedSessionKey(pt.key)}
                            className={`px-5 py-3 cursor-pointer transition flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                              isSelected
                                ? "bg-[#EFF6FF]/70"
                                : "hover:bg-[#F4F8FD]"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: meta.color }}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-[#0F172A]">
                                    {pt.sessionId}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                                  >
                                    {meta.label}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#64748B] mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono">
                                  <span>IP: {pt.ip}</span>
                                  <span>Vị trí: {loc || "Nội bộ"}</span>
                                  <span className="text-[#1565C0] font-semibold">
                                    Tọa độ: {pt.geo.loc || "—"}
                                  </span>
                                  <span className="truncate max-w-[200px]" title={pt.userAgent}>
                                    Thiết bị: {pt.userAgent}
                                  </span>
                                  {pt.canaryValues.length > 0 && (
                                    <span className="text-[#FF5A5F] font-semibold truncate max-w-[200px]">
                                      Mồi: {pt.canaryValues[0]}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedSessionKey(pt.key);
                                setConversationModalKey(pt.key);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white text-[11px] font-semibold transition shrink-0 self-start md:self-auto"
                            >
                              <MessageSquareText className="h-3.5 w-3.5" />
                              Xem hội thoại ({pt.logs.length})
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Conversation Detail Modal */}
      {modalSession && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#0F172A] truncate">
                  Chi tiết Cuộc hội thoại —{" "}
                  <span className="text-[#1565C0]">
                    {modalSession.projectName}
                  </span>
                </h3>
                <p className="text-xs text-[#64748B] font-mono mt-0.5">
                  Phiên: {modalSession.sessionId} •{" "}
                  {DANGER_META[modalSession.dangerLevel].label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConversationModalKey(null)}
                className="w-8 h-8 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] flex items-center justify-center text-[#1565C0] shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {/* Full 4-item Forensics Summary Box */}
              {(() => {
                const loc = [
                  modalSession.geo.city,
                  modalSession.geo.region,
                  modalSession.geo.country,
                ]
                  .filter(Boolean)
                  .join(", ");
                return (
                  <div className="rounded-2xl bg-[#F4F8FD] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <span className="text-[#64748B]">Địa chỉ IP thật: </span>
                      <span className="font-mono font-bold text-[#0F172A]">
                        {modalSession.ip}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B]">Vị trí: </span>
                      <span className="font-semibold text-[#0F172A]">
                        {loc || "Nội bộ / Đang xác định"}{" "}
                        {modalSession.geo.org ? `(${modalSession.geo.org})` : ""}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[#64748B]">Tọa độ (Lat, Lon): </span>
                      <span className="font-mono font-bold text-[#1565C0]">
                        {modalSession.geo.loc || "Chưa xác định"}
                      </span>
                    </div>
                    <div className="sm:col-span-2 truncate">
                      <span className="text-[#64748B]">Thiết bị: </span>
                      <span className="font-mono text-[#0F172A]">
                        {modalSession.userAgent}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[#64748B]">Mồi nhử: </span>
                      <span className="font-mono font-bold text-[#1565C0]">
                        {modalSession.canaryValues.length > 0
                          ? modalSession.canaryValues.join(", ")
                          : "Không (Phiên người dùng chính đáng)"}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {modalSession.logs.length === 0 ? (
                <div className="rounded-2xl bg-[#F4F8FD] p-6 text-center text-xs text-[#64748B]">
                  Chưa có tin nhắn nào được ghi nhận cho phiên này.
                </div>
              ) : (
                modalSession.logs.map((entry) => {
                  const isHoney =
                    Boolean(entry.honeypot_response) ||
                    entry.detection_source !== "none";
                  return (
                    <div key={entry.id} className="space-y-2">
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-[18px] bg-[#1565C0] text-white px-4 py-2.5 text-xs leading-relaxed">
                          <div className="text-[10px] text-white/70 mb-0.5 font-mono">
                            {new Date(entry.created_at).toLocaleTimeString(
                              "vi-VN"
                            )}
                          </div>
                          {entry.user_prompt}
                        </div>
                      </div>

                      {entry.honeypot_response && (
                        <div className="flex justify-start">
                          <div className="max-w-[85%] rounded-[18px] bg-[#FFEFEF] text-[#0F172A] px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap">
                            <div className="text-[10px] font-bold text-[#FF5A5F] mb-1">
                              AI Đóng Thế (Honeypot)
                            </div>
                            {entry.honeypot_response}
                          </div>
                        </div>
                      )}

                      {!isHoney && (
                        <div className="text-[11px] text-[#2ECC71] font-semibold pl-2">
                          ✓ Phiên hợp lệ (Người dùng chính đáng)
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConversationModalKey(null)}
                className="px-4 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-xs font-semibold text-[#1565C0]"
              >
                Đóng
              </button>
              {modalSession.dangerLevel !== "SAFE" && (
                <button
                  type="button"
                  onClick={() =>
                    handleResetSession(
                      modalSession.projectId,
                      modalSession.sessionId
                    )
                  }
                  disabled={resettingSession === modalSession.sessionId}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-semibold transition disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {resettingSession === modalSession.sessionId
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

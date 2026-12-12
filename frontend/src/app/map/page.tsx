"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Crosshair,
  Globe,
  MapPin,
  MessageSquareText,
  Radar,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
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

interface EnrichedCanary extends CanaryToken {
  projectName: string;
}

interface EnrichedLog extends AttackLog {
  projectName: string;
}

interface MapCluster {
  key: string;
  x: number;
  y: number;
  hits: EnrichedCanary[];
  primary: EnrichedCanary;
}

function projectLatLonToSvg(loc?: string): { x: number; y: number } {
  if (!loc || !loc.includes(",")) {
    return { x: 475, y: 155 };
  }
  const [latStr, lonStr] = loc.split(",");
  const lat = parseFloat(latStr);
  const lon = parseFloat(lonStr);
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return { x: 475, y: 155 };
  }
  const x = Math.max(36, Math.min(540, ((lon + 180) / 360) * 600));
  const y = Math.max(30, Math.min(250, ((90 - lat) / 180) * 280));
  return { x, y };
}

export default function AttackerMapPage() {
  const { projects, selectedProjectId, setSelectedProjectId } = usePortal();
  const [allCanaries, setAllCanaries] = useState<EnrichedCanary[]>([]);
  const [allLogs, setAllLogs] = useState<EnrichedLog[]>([]);
  const [filterProjectId, setFilterProjectId] = useState<string>(
    selectedProjectId || "all"
  );
  const [selectedHitId, setSelectedHitId] = useState<string | null>(null);
  const [conversationModalHit, setConversationModalHit] =
    useState<EnrichedCanary | null>(null);
  const [resettingSession, setResettingSession] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  // Sync map filter whenever the user switches project in the Header
  useEffect(() => {
    if (selectedProjectId) {
      setFilterProjectId(selectedProjectId);
      setSelectedHitId(null);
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
      const results = await Promise.all(
        projects.map(async (proj) => {
          const [canaryList, logList] = await Promise.all([
            fetchProjectCanaries(proj.id),
            fetchProjectLogs(proj.id),
          ]);
          return {
            canaries: canaryList.map((c) => ({ ...c, projectName: proj.name })),
            logs: logList.map((l) => ({ ...l, projectName: proj.name })),
          };
        })
      );

      const mergedCanaries = results
        .flatMap((r) => r.canaries)
        .sort(
          (a, b) =>
            new Date(b.last_triggered_at || b.created_at).getTime() -
            new Date(a.last_triggered_at || a.created_at).getTime()
        );
      const mergedLogs = results
        .flatMap((r) => r.logs)
        .sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );

      setAllCanaries(mergedCanaries);
      setAllLogs(mergedLogs);
      setLastUpdated(new Date().toLocaleTimeString("vi-VN"));
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [projects]);

  useEffect(() => {
    loadAllData();
    const timer = setInterval(loadAllData, 3000);
    return () => clearInterval(timer);
  }, [loadAllData]);

  const filteredTriggered = useMemo(() => {
    return allCanaries.filter((c) => {
      if (!c.is_triggered) return false;
      if (filterProjectId !== "all" && c.project_id !== filterProjectId) {
        return false;
      }
      return true;
    });
  }, [allCanaries, filterProjectId]);

  // Spread markers that share the same GeoIP coordinates into distinct non-overlapping spots
  const mapClusters = useMemo<MapCluster[]>(() => {
    const coordCounts: Record<string, number> = {};
    return filteredTriggered.map((hit) => {
      const base = projectLatLonToSvg(hit.geo_info?.loc);
      const bucket = `${Math.round(base.x / 10)}_${Math.round(base.y / 10)}`;
      const idx = coordCounts[bucket] || 0;
      coordCounts[bucket] = idx + 1;

      let x = base.x;
      let y = base.y;
      if (idx > 0) {
        // Golden-angle spiral spread so multiple hits never sit on the exact same spot
        const angle = idx * 2.39996;
        const radius = 42 + Math.floor((idx - 1) / 3) * 30;
        x = Math.max(48, Math.min(540, base.x + Math.cos(angle) * radius * 1.3));
        y = Math.max(32, Math.min(248, base.y + Math.sin(angle) * radius * 0.85));
      }

      return {
        key: hit.id,
        x,
        y,
        hits: [hit],
        primary: hit,
      };
    });
  }, [filteredTriggered]);

  const selectedHit = useMemo(
    () =>
      filteredTriggered.find((c) => c.id === selectedHitId) ||
      filteredTriggered[0] ||
      null,
    [filteredTriggered, selectedHitId]
  );

  const getSessionConversation = useCallback(
    (hit: EnrichedCanary | null): EnrichedLog[] => {
      if (!hit || !hit.session_id) return [];
      return allLogs.filter(
        (l) =>
          l.project_id === hit.project_id && l.session_id === hit.session_id
      );
    },
    [allLogs]
  );

  const handleResetSession = async (projectId: string, sessionId: string) => {
    setResettingSession(sessionId);
    try {
      await resetSession(projectId, sessionId);
      await loadAllData();
      setConversationModalHit(null);
    } catch {
      // Ignore
    } finally {
      setResettingSession(null);
    }
  };

  const modalConversation = useMemo(
    () => getSessionConversation(conversationModalHit),
    [conversationModalHit, getSessionConversation]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1A1A2E] tracking-tight flex items-center gap-2">
            <Radar className="h-5 w-5 text-[#4B3B9B]" />
            Bản đồ Quét Vị trí Kẻ Tấn Công
          </h2>
          <p className="text-xs text-[#8E8EA9] mt-1">
            Tổng hợp vị trí GeoIP, IP thật và chi tiết cuộc hội thoại của từng phiên cắn mồi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white shadow-[0_6px_18px_-6px_rgba(75,59,155,0.18)] text-xs font-semibold text-[#1A1A2E] tabular-nums">
            <RefreshCw className="h-3.5 w-3.5 text-[#38D9D6] animate-spin" />
            Quét 3s{lastUpdated ? ` • ${lastUpdated}` : ""}
          </span>

          <select
            value={filterProjectId}
            onChange={(e) => {
              const val = e.target.value;
              setFilterProjectId(val);
              setSelectedHitId(null);
              if (val !== "all") {
                setSelectedProjectId(val);
              }
            }}
            className="bg-white rounded-xl px-3.5 py-2 text-xs font-semibold text-[#1A1A2E] shadow-[0_6px_18px_-6px_rgba(75,59,155,0.18)] focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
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

      {/* 3D Radar Map Card */}
      <div className="rounded-[22px] bg-gradient-to-br from-[#1E1B4B] via-[#23235B] to-[#312E81] p-5 sm:p-6 text-white shadow-[0_20px_44px_-12px_rgba(30,27,75,0.45)] border border-white/10 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 relative z-10">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Crosshair className="h-4 w-4 text-[#38D9D6]" />
            </span>
            <div>
              <div className="text-sm font-bold">Radar Định Vị Trực Tuyến</div>
              <div className="text-[11px] text-white/65 tabular-nums">
                {mapClusters.length} cụm tọa độ • {filteredTriggered.length} lượt cắn mồi
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5A5F]/20 text-[#FF5A5F] border border-[#FF5A5F]/40 text-xs font-bold tabular-nums">
            <Siren className="h-3.5 w-3.5 animate-pulse" />
            {filteredTriggered.length} cảnh báo vị trí
          </span>
        </div>

        {/* SVG World Grid & Clustered Attack Beacons */}
        <div className="relative rounded-2xl bg-[#141236]/75 border border-white/10 overflow-hidden">
          <svg
            viewBox="0 0 600 280"
            className="w-full h-64 sm:h-72"
            aria-label="Bản đồ quét vị trí kẻ tấn công"
          >
            {[70, 140, 210].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2="600"
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 4"
              />
            ))}
            {[150, 300, 450].map((x) => (
              <line
                key={x}
                x1={x}
                y1="0"
                x2={x}
                y2="280"
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 4"
              />
            ))}

            {[
              [110, 85], [130, 75], [150, 95], [125, 115], [160, 130], [175, 175], [190, 200], [180, 225],
              [290, 68], [310, 62], [330, 74], [305, 92], [315, 135], [335, 160], [325, 195], [340, 215],
              [380, 72], [415, 68], [450, 78], [485, 86], [435, 110], [465, 130], [475, 155], [495, 170], [510, 215], [530, 220],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="3.2"
                fill="#38D9D6"
                fillOpacity="0.22"
              />
            ))}

            {/* Clustered Beacons — zero overlapping text */}
            {mapClusters.map((cluster) => {
              const isSelected = cluster.hits.some(
                (h) => h.id === selectedHit?.id
              );
              const labelText =
                cluster.primary.triggered_ip ||
                cluster.primary.session_id ||
                cluster.primary.token_value;
              const pillWidth = Math.max(92, labelText.length * 6.4 + 16);
              const pillX =
                cluster.x + 12 + pillWidth > 592
                  ? cluster.x - 12 - pillWidth
                  : cluster.x + 12;

              return (
                <g
                  key={cluster.key}
                  onClick={() => setSelectedHitId(cluster.primary.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={cluster.x}
                    cy={cluster.y}
                    r={isSelected ? "18" : "13"}
                    fill="#FF5A5F"
                    fillOpacity="0.22"
                    className="animate-ping"
                  />
                  <circle
                    cx={cluster.x}
                    cy={cluster.y}
                    r={isSelected ? "11" : "8"}
                    fill="none"
                    stroke={isSelected ? "#38D9D6" : "#FF5A5F"}
                    strokeWidth="1.8"
                  />
                  <circle
                    cx={cluster.x}
                    cy={cluster.y}
                    r="5"
                    fill={isSelected ? "#38D9D6" : "#FF5A5F"}
                  />

                  {/* Clean Pill Label */}
                  <rect
                    x={pillX}
                    y={cluster.y - 11}
                    width={pillWidth}
                    height="22"
                    rx="11"
                    fill={isSelected ? "#38D9D6" : "#1E1B4B"}
                    fillOpacity="0.92"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1"
                  />
                  <text
                    x={pillX + pillWidth / 2}
                    y={cluster.y + 3.5}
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

        {/* Selected Beacon Details Bar + View Conversation Button */}
        {selectedHit && (
          <div className="mt-4 rounded-2xl bg-white/10 backdrop-blur-md p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
              <div>
                <div className="text-white/60 text-[11px]">Dự án / Phiên</div>
                <div className="font-bold text-white truncate">
                  {selectedHit.projectName}
                </div>
                <div className="font-mono text-[#38D9D6] truncate">
                  {selectedHit.session_id || "—"}
                </div>
              </div>
              <div>
                <div className="text-white/60 text-[11px]">Địa chỉ IP thật</div>
                <div className="font-mono font-bold text-[#FF5A5F]">
                  {selectedHit.triggered_ip || "—"}
                </div>
                <div className="text-white/70 truncate">
                  {selectedHit.geo_info?.org || "Không rõ nhà mạng"}
                </div>
              </div>
              <div>
                <div className="text-white/60 text-[11px]">Vị trí GeoIP</div>
                <div className="font-semibold text-white">
                  {[
                    selectedHit.geo_info?.city,
                    selectedHit.geo_info?.region,
                    selectedHit.geo_info?.country,
                  ]
                    .filter(Boolean)
                    .join(", ") || "Đang xác định"}
                </div>
                <div className="font-mono text-white/60">
                  Tọa độ: {selectedHit.geo_info?.loc || "—"}
                </div>
              </div>
              <div>
                <div className="text-white/60 text-[11px]">Thiết bị &amp; Mồi nhử</div>
                <div
                  className="text-white truncate"
                  title={selectedHit.triggered_user_agent || ""}
                >
                  {selectedHit.triggered_user_agent || "—"}
                </div>
                <div className="font-mono text-white/60 truncate">
                  Mồi: {selectedHit.token_value}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConversationModalHit(selectedHit)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#38D9D6] hover:bg-[#2bc4c1] text-[#141236] font-bold text-xs shrink-0 shadow-md transition"
            >
              <MessageSquareText className="h-4 w-4" />
              Xem chi tiết cuộc hội thoại
            </button>
          </div>
        )}
      </div>

      {/* Full Aggregated Attacker Directory */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#1A1A2E] flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#FF5A5F]" />
          Danh sách Tổng hợp Dấu vết &amp; Hội thoại Theo Dự án
        </h3>

        {loading ? (
          <div className="rounded-[18px] bg-white p-8 text-center text-xs text-[#8E8EA9] shadow-[0_12px_32px_-8px_rgba(75,59,155,0.12)]">
            Đang tổng hợp dữ liệu định vị...
          </div>
        ) : filteredTriggered.length === 0 ? (
          <div className="rounded-[18px] bg-white p-10 text-center space-y-2 shadow-[0_12px_32px_-8px_rgba(75,59,155,0.12)]">
            <ShieldAlert className="h-8 w-8 text-[#4B3B9B]/50 mx-auto" />
            <div className="text-sm font-bold text-[#1A1A2E]">
              Chưa có kẻ tấn công nào cắn mồi nhử
            </div>
            <p className="text-xs text-[#8E8EA9]">
              Khi có người bấm vào liên kết báo cáo giả hoặc dùng API key giả, vị trí và cuộc hội thoại sẽ tự động hiện lên đây.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTriggered.map((hit) => {
              const geo = hit.geo_info || {};
              const loc = [geo.city, geo.region, geo.country]
                .filter(Boolean)
                .join(", ");
              const isSelected = selectedHit?.id === hit.id;
              const convCount = getSessionConversation(hit).length;
              return (
                <div
                  key={hit.id}
                  onClick={() => setSelectedHitId(hit.id)}
                  className={`rounded-[18px] bg-white p-4 cursor-pointer transition-all duration-200 border border-white/80 shadow-[0_14px_30px_-10px_rgba(75,59,155,0.18),0_4px_10px_-4px_rgba(26,26,46,0.06)] hover:-translate-y-0.5 ${
                    isSelected ? "ring-2 ring-[#4B3B9B]" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#FF5A5F]/15 text-[#FF5A5F] flex items-center justify-center shrink-0">
                        <Globe className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-sm font-bold text-[#1A1A2E]">
                          {hit.triggered_ip || "IP ẩn"}
                        </div>
                        <div className="text-xs text-[#8E8EA9] truncate">
                          {loc || "Chưa rõ vị trí"}{" "}
                          {geo.org ? `• ${geo.org}` : ""}
                        </div>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-full bg-[#FF5A5F] text-white text-[10px] font-bold shrink-0 tabular-nums">
                      {hit.triggered_count} lần
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="space-y-0.5 min-w-0">
                      <div className="truncate">
                        <span className="text-[#8E8EA9]">Dự án: </span>
                        <span className="font-bold text-[#4B3B9B]">
                          {hit.projectName}
                        </span>
                      </div>
                      <div className="truncate font-mono">
                        <span className="text-[#8E8EA9] font-sans">Phiên: </span>
                        <span className="font-semibold text-[#1A1A2E]">
                          {hit.session_id || "—"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedHitId(hit.id);
                        setConversationModalHit(hit);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-[11px] font-semibold transition shrink-0"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Xem hội thoại ({convCount})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Conversation Detail Modal */}
      {conversationModalHit && (
        <div className="fixed inset-0 z-50 bg-[#1A1A2E]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#1A1A2E] truncate">
                  Chi tiết Cuộc hội thoại —{" "}
                  <span className="text-[#4B3B9B]">
                    {conversationModalHit.projectName}
                  </span>
                </h3>
                <p className="text-xs text-[#8E8EA9] font-mono mt-0.5">
                  Phiên: {conversationModalHit.session_id || "—"} • IP:{" "}
                  {conversationModalHit.triggered_ip || "—"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConversationModalHit(null)}
                className="w-8 h-8 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] flex items-center justify-center text-[#4B3B9B] shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {/* Full Forensics Summary Box */}
              {(() => {
                const geo = conversationModalHit.geo_info || {};
                const loc = [geo.city, geo.region, geo.country].filter(Boolean).join(", ");
                return (
                  <div className="rounded-2xl bg-[#F4F2FB] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <span className="text-[#8E8EA9]">Địa chỉ IP thật: </span>
                      <span className="font-mono font-bold text-[#FF5A5F]">
                        {conversationModalHit.triggered_ip || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8E8EA9]">Vị trí: </span>
                      <span className="font-semibold text-[#1A1A2E]">
                        {loc || "Đang xác định"} {geo.org ? `(${geo.org})` : ""}
                      </span>
                    </div>
                    <div className="sm:col-span-2 truncate">
                      <span className="text-[#8E8EA9]">Thiết bị: </span>
                      <span className="font-mono text-[#1A1A2E]">
                        {conversationModalHit.triggered_user_agent || "—"}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[#8E8EA9]">Mồi nhử đã cắn: </span>
                      <span className="font-mono font-bold text-[#4B3B9B]">
                        {conversationModalHit.token_value}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {modalConversation.length === 0 ? (
                <div className="rounded-2xl bg-[#F8F7FC] p-6 text-center text-xs text-[#8E8EA9]">
                  Không tìm thấy lịch sử tin nhắn cho phiên này.
                </div>
              ) : (
                modalConversation.map((entry) => {
                  const isHoney =
                    Boolean(entry.honeypot_response) ||
                    entry.detection_source !== "none";
                  return (
                    <div key={entry.id} className="space-y-2">
                      {/* User message */}
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-[18px] bg-[#4B3B9B] text-white px-4 py-2.5 text-xs leading-relaxed">
                          <div className="text-[10px] text-white/70 mb-0.5 font-mono">
                            {new Date(entry.created_at).toLocaleTimeString(
                              "vi-VN"
                            )}
                          </div>
                          {entry.user_prompt}
                        </div>
                      </div>

                      {/* Honeypot / System response */}
                      {entry.honeypot_response && (
                        <div className="flex justify-start">
                          <div className="max-w-[85%] rounded-[18px] bg-[#FFEFEF] text-[#1A1A2E] px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap">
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
                onClick={() => setConversationModalHit(null)}
                className="px-4 py-2 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] text-xs font-semibold text-[#4B3B9B]"
              >
                Đóng
              </button>
              {conversationModalHit.session_id && (
                <button
                  type="button"
                  onClick={() =>
                    handleResetSession(
                      conversationModalHit.project_id,
                      conversationModalHit.session_id!
                    )
                  }
                  disabled={
                    resettingSession === conversationModalHit.session_id
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {resettingSession === conversationModalHit.session_id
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

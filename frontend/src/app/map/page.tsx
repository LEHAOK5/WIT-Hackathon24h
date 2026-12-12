"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Crosshair,
  Globe,
  MapPin,
  Radar,
  RefreshCw,
  ShieldAlert,
  Siren,
} from "lucide-react";
import { fetchProjectCanaries } from "@/lib/api";
import { CanaryToken } from "@/lib/types";
import { usePortal } from "@/components/PortalContext";

interface EnrichedCanary extends CanaryToken {
  projectName: string;
}

function projectLatLonToSvg(loc?: string): { x: number; y: number } {
  if (!loc || !loc.includes(",")) {
    // Default Vietnam / SEA coordinates (approx 16N, 106E)
    return { x: 475, y: 155 };
  }
  const [latStr, lonStr] = loc.split(",");
  const lat = parseFloat(latStr);
  const lon = parseFloat(lonStr);
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return { x: 475, y: 155 };
  }
  // Equirectangular projection onto 600x280 viewBox
  const x = Math.max(24, Math.min(576, ((lon + 180) / 360) * 600));
  const y = Math.max(24, Math.min(256, ((90 - lat) / 180) * 280));
  return { x, y };
}

export default function AttackerMapPage() {
  const { projects } = usePortal();
  const [allCanaries, setAllCanaries] = useState<EnrichedCanary[]>([]);
  const [filterProjectId, setFilterProjectId] = useState<string>("all");
  const [selectedHitId, setSelectedHitId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const loadAllCanaries = useCallback(async () => {
    if (projects.length === 0) {
      setAllCanaries([]);
      setLoading(false);
      return;
    }
    try {
      const results = await Promise.all(
        projects.map(async (proj) => {
          const list = await fetchProjectCanaries(proj.id);
          return list.map((c) => ({
            ...c,
            projectName: proj.name,
          }));
        })
      );
      const merged = results
        .flat()
        .sort(
          (a, b) =>
            new Date(b.last_triggered_at || b.created_at).getTime() -
            new Date(a.last_triggered_at || a.created_at).getTime()
        );
      setAllCanaries(merged);
      setLastUpdated(new Date().toLocaleTimeString("vi-VN"));
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [projects]);

  useEffect(() => {
    loadAllCanaries();
    const timer = setInterval(loadAllCanaries, 3000);
    return () => clearInterval(timer);
  }, [loadAllCanaries]);

  const filteredTriggered = useMemo(() => {
    return allCanaries.filter((c) => {
      if (!c.is_triggered) return false;
      if (filterProjectId !== "all" && c.project_id !== filterProjectId) {
        return false;
      }
      return true;
    });
  }, [allCanaries, filterProjectId]);

  const selectedHit = useMemo(
    () =>
      filteredTriggered.find((c) => c.id === selectedHitId) ||
      filteredTriggered[0] ||
      null,
    [filteredTriggered, selectedHitId]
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
            Tổng hợp toàn bộ dấu vết IP, vị trí địa lý và thiết bị khi kẻ xấu kích hoạt mồi nhử trên tất cả dự án.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white shadow-[0_6px_18px_-6px_rgba(75,59,155,0.18)] text-xs font-semibold text-[#1A1A2E] tabular-nums">
            <RefreshCw className="h-3.5 w-3.5 text-[#38D9D6] animate-spin" />
            Quét 3s{lastUpdated ? ` • ${lastUpdated}` : ""}
          </span>

          <select
            value={filterProjectId}
            onChange={(e) => setFilterProjectId(e.target.value)}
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
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Crosshair className="h-4 w-4 text-[#38D9D6]" />
            </span>
            <div>
              <div className="text-sm font-bold">
                Radar Định Vị Trực Tuyến
              </div>
              <div className="text-[11px] text-white/65 tabular-nums">
                Phát hiện {filteredTriggered.length} điểm truy cập mồi nhử
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5A5F]/20 text-[#FF5A5F] border border-[#FF5A5F]/40 text-xs font-bold tabular-nums">
            <Siren className="h-3.5 w-3.5 animate-pulse" />
            {filteredTriggered.length} cảnh báo vị trí
          </span>
        </div>

        {/* SVG World Grid & Attack Beacons */}
        <div className="relative rounded-2xl bg-[#141236]/70 border border-white/10 overflow-hidden">
          <svg
            viewBox="0 0 600 280"
            className="w-full h-64 sm:h-72"
            aria-label="Bản đồ quét vị trí kẻ tấn công"
          >
            {/* Grid lines */}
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

            {/* Stylized continent dot clusters */}
            {[
              // Americas
              [110, 85], [130, 75], [150, 95], [125, 115], [160, 130], [175, 175], [190, 200], [180, 225],
              // Europe & Africa
              [290, 68], [310, 62], [330, 74], [305, 92], [315, 135], [335, 160], [325, 195], [340, 215],
              // Asia & SEA & Australia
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

            {/* Plot each triggered canary */}
            {filteredTriggered.map((hit) => {
              const { x, y } = projectLatLonToSvg(hit.geo_info?.loc);
              const isSelected = selectedHit?.id === hit.id;
              return (
                <g
                  key={hit.id}
                  onClick={() => setSelectedHitId(hit.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? "18" : "12"}
                    fill="#FF5A5F"
                    fillOpacity="0.22"
                    className="animate-ping"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? "11" : "8"}
                    fill="none"
                    stroke={isSelected ? "#38D9D6" : "#FF5A5F"}
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="5"
                    fill={isSelected ? "#38D9D6" : "#FF5A5F"}
                  />
                  <text
                    x={x + 10}
                    y={y + 4}
                    fill="#FFFFFF"
                    fontSize="10"
                    fontFamily="monospace"
                    opacity="0.9"
                  >
                    {hit.triggered_ip || hit.token_value}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Beacon Details Bar */}
        {selectedHit && (
          <div className="mt-4 rounded-2xl bg-white/10 backdrop-blur-md p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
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
              <div className="text-white truncate" title={selectedHit.triggered_user_agent || ""}>
                {selectedHit.triggered_user_agent || "—"}
              </div>
              <div className="font-mono text-white/60 truncate">
                Mồi: {selectedHit.token_value}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Full Aggregated Attacker Directory */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#1A1A2E] flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#FF5A5F]" />
          Danh sách Tổng hợp Dấu vết Theo Dự án &amp; Phiên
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
              Khi có người bấm vào liên kết báo cáo giả hoặc dùng API key giả, vị trí và IP sẽ tự động hiện lên bản đồ này.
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
                          {loc || "Chưa rõ vị trí"} {geo.org ? `• ${geo.org}` : ""}
                        </div>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-full bg-[#FF5A5F] text-white text-[10px] font-bold shrink-0 tabular-nums">
                      {hit.triggered_count} lần
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

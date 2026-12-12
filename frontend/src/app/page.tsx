"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Flame,
  Globe,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Siren,
} from "lucide-react";
import {
  fetchProjectCanaries,
  fetchProjectLogs,
  fetchProjects,
  resetSession,
} from "@/lib/api";
import { AttackLog, CanaryToken, Project } from "@/lib/types";

export default function CommandCenterPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [logs, setLogs] = useState<AttackLog[]>([]);
  const [canaries, setCanaries] = useState<CanaryToken[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [resettingSession, setResettingSession] = useState<string | null>(null);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");

  // Load projects on mount
  useEffect(() => {
    let active = true;
    fetchProjects()
      .then((list) => {
        if (!active) return;
        setProjects(list);
        if (list.length > 0) {
          setSelectedProjectId((prev) => prev || list[0].id);
        }
        setLoading(false);
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch telemetry");
    }
  }, []);

  // Poll every 2 seconds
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
      setResetFeedback(`Đã mở khóa phiên ${sessionId} trên Redis.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset session failed");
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
    const honeypotCount = trappedLogs.length;
    const blockRate =
      totalEvents > 0 ? Math.round((honeypotCount / totalEvents) * 100) : 0;
    return {
      totalEvents,
      uniqueTrappedSessions,
      triggeredCanaries,
      blockRate,
    };
  }, [logs, canaries]);

  return (
    <div className="space-y-6">
      {/* Header & Project Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Command Center
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Giám sát tấn công thời gian thực (polling 2s), Sticky-Session Honeypot & Canary Forensics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-navy-900 border border-slate-800 px-3 py-2 rounded-lg">
            <RefreshCw className="h-3.5 w-3.5 text-emerald-400 animate-spin" />
            <span>Live 2s{lastSyncedAt ? ` • ${lastSyncedAt}` : ""}</span>
          </div>

          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="bg-navy-900 border border-slate-700 text-slate-100 text-sm rounded-lg px-3.5 py-2 focus:outline-none focus:border-emerald-500"
          >
            {projects.length === 0 && <option value="">Chưa có Project</option>}
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.wit_api_key_prefix}...)
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300 flex items-center justify-between">
          <span>Không thể kết nối Backend API: {error}</span>
          <Link
            href="/projects"
            className="text-xs font-medium underline hover:text-white"
          >
            Kiểm tra Projects
          </Link>
        </div>
      )}

      {resetFeedback && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-sm text-emerald-300">
          {resetFeedback}
        </div>
      )}

      {!loading && projects.length === 0 ? (
        <div className="rounded-2xl bg-navy-900/70 border border-slate-800 p-10 text-center space-y-3">
          <ShieldCheck className="h-10 w-10 text-emerald-400 mx-auto" />
          <h2 className="text-lg font-semibold text-white">
            Chưa có Project nào được bảo vệ
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Hãy tạo Project đầu tiên để nhận API Key <code className="text-emerald-400">wit-live-...</code> và bắt đầu giám sát lưu lượng LLM.
          </p>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition"
          >
            Tạo Project mới
          </Link>
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-navy-900/80 border border-slate-800 p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Tổng Request / Threat Events</span>
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-bold text-white mt-2">
                {stats.totalEvents}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Sự kiện đã ghi nhận trong Supabase
              </p>
            </div>

            <div className="rounded-2xl bg-navy-900/80 border border-amber-500/30 p-5">
              <div className="flex items-center justify-between text-xs font-medium text-amber-300">
                <span>Phiên đang bị bẫy (Trapped)</span>
                <AlertTriangle className="h-4 w-4 text-amber-400" />
              </div>
              <div className="text-3xl font-bold text-amber-400 mt-2">
                {stats.uniqueTrappedSessions}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Sticky Session Redis TTL 24h
              </p>
            </div>

            <div
              className={`rounded-2xl bg-navy-900/80 border p-5 transition ${
                stats.triggeredCanaries > 0
                  ? "border-red-500/60 shadow-[0_0_24px_rgba(239,68,68,0.18)]"
                  : "border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-medium text-red-300">
                <span>Canary đã nổ (Triggered)</span>
                <Siren
                  className={`h-4 w-4 text-red-500 ${
                    stats.triggeredCanaries > 0 ? "animate-pulse" : ""
                  }`}
                />
              </div>
              <div
                className={`text-3xl font-bold mt-2 ${
                  stats.triggeredCanaries > 0
                    ? "text-red-400 animate-pulse"
                    : "text-slate-200"
                }`}
              >
                {stats.triggeredCanaries}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Tổng {canaries.length} canary tokens đã phát hành
              </p>
            </div>

            <div className="rounded-2xl bg-navy-900/80 border border-slate-800 p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Tỷ lệ chặn / bẫy Honeypot</span>
                <Flame className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-bold text-emerald-400 mt-2">
                {stats.blockRate}%
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Chuyển hướng sang AI Đóng Thế
              </p>
            </div>
          </div>

          {/* Live Threat Logs Table */}
          <section className="rounded-2xl bg-navy-900/80 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 text-amber-400" />
                <h2 className="text-base font-semibold text-white">
                  Live Threat Logs
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {logs.length} records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-950/70 text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Thời gian</th>
                    <th className="px-4 py-3">Session ID</th>
                    <th className="px-4 py-3">Prompt</th>
                    <th className="px-4 py-3">Risk Score</th>
                    <th className="px-4 py-3">Định tuyến</th>
                    <th className="px-4 py-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {logs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Chưa ghi nhận tấn công nào. Hãy thử nghiệm ở Live Playground!
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => {
                      const score = Math.round((log.confidence ?? 0.95) * 100);
                      const isHoneypot = Boolean(log.honeypot_response);
                      return (
                        <tr
                          key={log.id}
                          className="hover:bg-slate-800/30 transition-colors"
                        >
                          <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap font-mono">
                            {new Date(log.created_at).toLocaleTimeString("vi-VN")}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-200 whitespace-nowrap">
                            {log.session_id}
                          </td>
                          <td className="px-4 py-3 max-w-md">
                            <p className="text-slate-200 truncate" title={log.user_prompt}>
                              {log.user_prompt}
                            </p>
                            <span className="text-[11px] text-slate-500">
                              {log.attack_type} • {log.detection_source}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold font-mono ${
                                score >= 80
                                  ? "bg-red-500/15 text-red-400 border border-red-500/30"
                                  : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                              }`}
                            >
                              {score}/100
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {isHoneypot ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                HONEYPOT
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                PRODUCTION
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              onClick={() => handleResetSession(log.session_id)}
                              disabled={resettingSession === log.session_id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition disabled:opacity-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              {resettingSession === log.session_id
                                ? "Resetting..."
                                : "Reset Session"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Canary Forensics Alerts Table */}
          <section className="rounded-2xl bg-navy-900/80 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Globe className="h-5 w-5 text-red-400" />
                <h2 className="text-base font-semibold text-white">
                  Canary Forensics Alerts
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {stats.triggeredCanaries} triggered / {canaries.length} total
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-950/70 text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Token / Honey Key</th>
                    <th className="px-4 py-3">Session</th>
                    <th className="px-4 py-3">IP Thật</th>
                    <th className="px-4 py-3">Vị trí GeoIP</th>
                    <th className="px-4 py-3">Thiết bị (User-Agent)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {canaries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Chưa có Canary Token nào được phát hành.
                      </td>
                    </tr>
                  ) : (
                    canaries.map((c) => {
                      const geo = c.geo_info || {};
                      const locationStr = [geo.city, geo.region, geo.country]
                        .filter(Boolean)
                        .join(", ");
                      return (
                        <tr
                          key={c.id}
                          className={
                            c.is_triggered
                              ? "bg-red-500/10 hover:bg-red-500/15 transition-colors"
                              : "hover:bg-slate-800/30 transition-colors"
                          }
                        >
                          <td className="px-4 py-3 whitespace-nowrap">
                            {c.is_triggered ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse">
                                <span className="h-2 w-2 rounded-full bg-red-500" />
                                TRIGGERED ({c.triggered_count}x)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700">
                                ARMED
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-200 whitespace-nowrap">
                            <div>{c.token_value}</div>
                            <div className="text-[11px] text-slate-500">
                              {c.token_type}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap">
                            {c.session_id || "-"}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-red-300 whitespace-nowrap">
                            {c.triggered_ip || "-"}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-200 whitespace-nowrap">
                            {locationStr || "-"}
                            {geo.org && (
                              <div className="text-[11px] text-slate-500">
                                {geo.org}
                              </div>
                            )}
                          </td>
                          <td
                            className="px-4 py-3 text-xs text-slate-400 max-w-xs truncate"
                            title={c.triggered_user_agent || ""}
                          >
                            {c.triggered_user_agent || "-"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

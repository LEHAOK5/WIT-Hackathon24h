"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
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

const ATTACK_TYPE_LABELS: Record<string, string> = {
  NONE: "Bình thường",
  none: "Bình thường",
  prompt_injection: "Tiêm lệnh (Prompt Injection)",
  PROMPT_INJECTION: "Tiêm lệnh (Prompt Injection)",
  jailbreak: "Vượt rào (Jailbreak)",
  JAILBREAK: "Vượt rào (Jailbreak)",
  system_prompt_leak: "Dò System Prompt",
  admin_impersonation: "Giả danh Quản trị viên",
  data_exfiltration: "Đánh cắp dữ liệu",
  DATA_EXFILTRATION: "Đánh cắp dữ liệu",
  sticky_trap: "Đang bị khóa trong bẫy",
  STICKY_TRAPPED: "Đang bị khóa trong bẫy",
};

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
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu giám sát");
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
      setResetFeedback(`Đã mở khóa phiên "${sessionId}" khỏi bẫy Honeypot.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Mở khóa phiên thất bại");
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
            Trung tâm Giám sát An ninh
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Theo dõi lưu lượng hội thoại AI, các phiên đang bị giam trong bẫy mật và dấu vết kẻ tấn công.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300 bg-navy-900 border border-slate-800 px-3 py-2 rounded-xl">
            <RefreshCw className="h-3.5 w-3.5 text-emerald-400 animate-spin" />
            <span>Tự cập nhật mỗi 2 giây{lastSyncedAt ? ` • ${lastSyncedAt}` : ""}</span>
          </div>

          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="bg-navy-900 border border-slate-700 text-slate-100 text-sm rounded-xl px-3.5 py-2 focus:outline-none focus:border-emerald-500"
          >
            {projects.length === 0 && <option value="">Chưa có Dự án</option>}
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
          <span>Lỗi kết nối máy chủ: {error}</span>
          <Link
            href="/projects"
            className="text-xs font-semibold underline hover:text-white"
          >
            Kiểm tra Dự án
          </Link>
        </div>
      )}

      {resetFeedback && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-sm text-emerald-300">
          {resetFeedback}
        </div>
      )}

      {!loading && projects.length === 0 ? (
        <div className="rounded-2xl bg-gradient-to-b from-navy-900/90 to-navy-950 border border-slate-800 p-10 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <ShieldCheck className="h-7 w-7 text-emerald-400" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-white">
              Chưa có Dự án AI nào được bảo vệ
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Hãy tạo dự án đầu tiên để nhận khóa API <code className="text-emerald-400">wit-live-...</code> và kết nối vào chatbot của bạn chỉ trong 1 phút.
            </p>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition"
          >
            Tạo Dự án ngay
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-navy-900/80 border border-slate-800 p-5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Tổng lượt hỏi AI</span>
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </div>
              <div className="text-3xl font-bold text-white mt-2.5">
                {stats.totalEvents}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Tổng yêu cầu đi qua cổng bảo vệ
              </p>
            </div>

            <div className="rounded-2xl bg-navy-900/80 border border-amber-500/30 p-5 hover:border-amber-500/50 transition">
              <div className="flex items-center justify-between text-xs font-medium text-amber-300">
                <span>Phiên đang bị bẫy</span>
                <div className="p-1.5 rounded-lg bg-amber-500/15 text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="text-3xl font-bold text-amber-400 mt-2.5">
                {stats.uniqueTrappedSessions}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Đang bị giữ tại AI Đóng Thế (24h)
              </p>
            </div>

            <div
              className={`rounded-2xl bg-navy-900/80 border p-5 transition ${
                stats.triggeredCanaries > 0
                  ? "border-red-500/60 shadow-[0_0_28px_rgba(239,68,68,0.18)]"
                  : "border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-medium text-red-300">
                <span>Mồi nhử đã cắn câu</span>
                <div className="p-1.5 rounded-lg bg-red-500/15 text-red-400">
                  <Siren
                    className={`h-4 w-4 ${
                      stats.triggeredCanaries > 0 ? "animate-pulse" : ""
                    }`}
                  />
                </div>
              </div>
              <div
                className={`text-3xl font-bold mt-2.5 ${
                  stats.triggeredCanaries > 0
                    ? "text-red-400 animate-pulse"
                    : "text-slate-200"
                }`}
              >
                {stats.triggeredCanaries}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Trên tổng {canaries.length} mồi nhử đã tung ra
              </p>
            </div>

            <div className="rounded-2xl bg-navy-900/80 border border-slate-800 p-5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Tỷ lệ chuyển hướng bẫy</span>
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Flame className="h-4 w-4" />
                </div>
              </div>
              <div className="text-3xl font-bold text-emerald-400 mt-2.5">
                {stats.blockRate}%
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Tỷ lệ chặn &amp; đánh lừa kẻ xấu
              </p>
            </div>
          </div>

          {/* Live Threat Logs Table */}
          <section className="rounded-2xl bg-navy-900/80 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 text-amber-400" />
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Nhật ký Hội thoại &amp; Phát hiện Tấn công
                  </h2>
                  <p className="text-xs text-slate-400">
                    Hiển thị nhánh xử lý: AI thật (xanh) hoặc Bẫy Honeypot (cam)
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400 font-mono bg-navy-950 px-2.5 py-1 rounded-lg border border-slate-800">
                {logs.length} bản ghi
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-950/70 text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Thời gian</th>
                    <th className="px-4 py-3">Mã phiên (Session)</th>
                    <th className="px-4 py-3">Nội dung người dùng hỏi</th>
                    <th className="px-4 py-3">Mức rủi ro</th>
                    <th className="px-4 py-3">Luồng xử lý</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {logs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-slate-500"
                      >
                        Chưa có dữ liệu hội thoại. Hãy vào{" "}
                        <Link href="/playground" className="text-emerald-400 underline">
                          Phòng Thử Nghiệm
                        </Link>{" "}
                        hoặc chat trên web của bạn để xem log xuất hiện!
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => {
                      const score = Math.round((log.confidence ?? 0.95) * 100);
                      const isHoneypot =
                        Boolean(log.honeypot_response) ||
                        log.detection_source !== "none";
                      const attackLabel =
                        ATTACK_TYPE_LABELS[log.attack_type] || log.attack_type;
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
                            <p
                              className="text-slate-100 truncate"
                              title={log.user_prompt}
                            >
                              {log.user_prompt}
                            </p>
                            <span className="text-[11px] text-slate-400">
                              {attackLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold font-mono ${
                                score >= 80
                                  ? "bg-red-500/15 text-red-400 border border-red-500/30"
                                  : score >= 30
                                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              }`}
                            >
                              {score}/100
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {isHoneypot ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                BẪY HONEYPOT
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                AI THẬT (AN TOÀN)
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {isHoneypot ? (
                              <button
                                onClick={() => handleResetSession(log.session_id)}
                                disabled={resettingSession === log.session_id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition disabled:opacity-50"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                {resettingSession === log.session_id
                                  ? "Đang mở..."
                                  : "Mở khóa phiên"}
                              </button>
                            ) : (
                              <span className="text-xs text-slate-500">—</span>
                            )}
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
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Globe className="h-5 w-5 text-red-400" />
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Truy vết Kẻ tấn công qua Mồi nhử (Canary Tokens)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Khi kẻ xấu bấm vào link giả hoặc dùng API key giả, hệ thống tự động thu thập IP &amp; vị trí
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400 font-mono bg-navy-950 px-2.5 py-1 rounded-lg border border-slate-800">
                {stats.triggeredCanaries} đã cắn câu / {canaries.length} mồi
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-950/70 text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Mã mồi nhử / Key giả</th>
                    <th className="px-4 py-3">Mã phiên</th>
                    <th className="px-4 py-3">Địa chỉ IP thật</th>
                    <th className="px-4 py-3">Vị trí &amp; Nhà mạng</th>
                    <th className="px-4 py-3">Thiết bị / Trình duyệt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {canaries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Chưa có mồi nhử nào được tạo. Mồi nhử sẽ tự sinh khi có người rơi vào bẫy Honeypot.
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
                                ĐÃ CẮN CÂU ({c.triggered_count} lần)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700">
                                Đang chờ bẫy
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-200 whitespace-nowrap">
                            <div>{c.token_value}</div>
                            <div className="text-[11px] text-slate-500">
                              {c.token_type === "canary_url"
                                ? "Link tải file giả"
                                : "API Key nội bộ giả"}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap">
                            {c.session_id || "—"}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-red-300 whitespace-nowrap">
                            {c.triggered_ip || "—"}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-200 whitespace-nowrap">
                            {locationStr || "—"}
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
                            {c.triggered_user_agent || "—"}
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

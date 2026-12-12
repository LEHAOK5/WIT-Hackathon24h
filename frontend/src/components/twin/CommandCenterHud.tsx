"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Crosshair,
  FlaskConical,
  KeyRound,
  Lock,
  Minus,
  Plus,
  Radar,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  TWIN_NODES,
  TwinNodeId,
  useDigitalTwin,
} from "@/components/twin/DigitalTwinContext";
import { LiveSessionFeedHud } from "@/components/twin/LiveSessionFeedHud";

interface CommandCenterHudProps {
  totalEvents: number;
  uniqueTrappedSessions: number;
  blockRate: number;
  totalCanaries: number;
  triggeredCanaries: number;
  bannedCount: number;
  projectCount: number;
}

const DEFENSE_STEPS = [
  { num: "01", label: "Tiếp nhận", activeOn: ["idle", "approaching"] },
  { num: "02", label: "Phân tích ngữ cảnh", activeOn: ["scanning"] },
  { num: "03", label: "Chấm điểm rủi ro", activeOn: ["scanning"] },
  {
    num: "04",
    label: "Điều hướng AI / Honeypot",
    activeOn: ["chatting_safe", "trapped_honeypot"],
  },
  {
    num: "05",
    label: "Truy vết Canary",
    activeOn: ["trapped_honeypot", "banned_ejected"],
  },
];

export function CommandCenterHud({
  totalEvents,
  uniqueTrappedSessions,
  blockRate,
  totalCanaries,
  triggeredCanaries,
  bannedCount,
  projectCount,
}: CommandCenterHudProps) {
  const {
    selectedNode,
    setSelectedNode,
    sendCameraCommand,
    simState,
    triggerChatSimulation,
    resetSimulation,
  } = useDigitalTwin();

  const nodeMeta = TWIN_NODES[selectedNode];

  return (
    <div className="relative w-full h-full flex flex-col justify-between pointer-events-none select-none">
      {/* TOP ROW: 3 KPI Cards (Left) + Camera Controls & Node Inspector (Right) */}
      <div className="flex flex-col lg:flex-row items-start justify-between gap-3">
        {/* Top-Left: 3 Floating Glassmorphism KPI Cards */}
        <div className="pointer-events-auto grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full lg:w-auto max-w-2xl">
          <div className="rounded-2xl bg-white/82 backdrop-blur-xl border border-white/90 shadow-[0_10px_28px_rgba(15,23,42,0.08)] px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">
                Tổng phiên / yêu cầu
              </div>
              <div className="text-lg font-extrabold text-[#0F172A] tabular-nums leading-tight">
                {totalEvents}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white/82 backdrop-blur-xl border border-white/90 shadow-[0_10px_28px_rgba(15,23,42,0.08)] px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">
                Chặn Honeypot
              </div>
              <div className="text-lg font-extrabold text-[#0F172A] tabular-nums leading-tight">
                {blockRate}%{" "}
                <span className="text-[11px] font-semibold text-[#64748B]">
                  ({uniqueTrappedSessions} phiên)
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white/82 backdrop-blur-xl border border-white/90 shadow-[0_10px_28px_rgba(15,23,42,0.08)] px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#64748B]">
                Canary &amp; Thiết bị khóa
              </div>
              <div className="text-lg font-extrabold text-[#0F172A] tabular-nums leading-tight">
                {triggeredCanaries}/{totalCanaries}{" "}
                <span className="text-[11px] font-semibold text-rose-600">
                  • {bannedCount} ban
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right: Camera Controls + Node Inspector */}
        <div className="pointer-events-auto flex items-start gap-2.5 self-end lg:self-auto">
          {/* Camera Controls */}
          <div className="rounded-2xl bg-white/85 backdrop-blur-xl border border-white/90 shadow-[0_10px_28px_rgba(15,23,42,0.08)] p-1.5 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => sendCameraCommand("zoomIn")}
              title="Phóng to"
              className="w-8 h-8 rounded-xl hover:bg-blue-50 text-[#0F172A] hover:text-[#2563EB] flex items-center justify-center transition"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => sendCameraCommand("zoomOut")}
              title="Thu nhỏ"
              className="w-8 h-8 rounded-xl hover:bg-blue-50 text-[#0F172A] hover:text-[#2563EB] flex items-center justify-center transition"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => sendCameraCommand("rotateLeft")}
              title="Xoay trái"
              className="w-8 h-8 rounded-xl hover:bg-blue-50 text-[#0F172A] hover:text-[#2563EB] flex items-center justify-center transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => sendCameraCommand("rotateRight")}
              title="Xoay phải"
              className="w-8 h-8 rounded-xl hover:bg-blue-50 text-[#0F172A] hover:text-[#2563EB] flex items-center justify-center transition"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => sendCameraCommand("reset")}
              title="Reset Camera"
              className="w-8 h-8 rounded-xl bg-blue-50 hover:bg-[#2563EB] text-[#2563EB] hover:text-white flex items-center justify-center transition"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Node Inspector Card */}
          <div className="hidden sm:block w-72 rounded-2xl bg-white/85 backdrop-blur-xl border border-white/90 shadow-[0_14px_36px_rgba(15,23,42,0.12)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono font-bold text-[#2563EB] tracking-wider">
                  {nodeMeta.code}
                </div>
                <div className="text-xs font-extrabold text-[#0F172A]">
                  {nodeMeta.name}
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${nodeMeta.badgeBg}`}
              >
                {nodeMeta.badgeText}
              </span>
            </div>

            <p className="text-[11px] text-[#475569] leading-relaxed">
              {nodeMeta.description}
            </p>

            <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-200/70">
              {nodeMeta.metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-slate-50/90 px-2 py-1.5 text-center"
                >
                  <div className="text-[9px] text-[#64748B] truncate">
                    {m.label}
                  </div>
                  <div className="text-[10px] font-bold text-[#0F172A] truncate">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1 pt-1">
              {(["proxy", "upstream", "honeypot", "canary"] as TwinNodeId[]).map(
                (id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedNode(id)}
                    className={`flex-1 py-1 rounded-lg text-[10px] font-bold capitalize transition ${
                      selectedNode === id
                        ? "bg-[#2563EB] text-white"
                        : "bg-slate-100 text-[#475569] hover:bg-blue-50"
                    }`}
                  >
                    {id}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: Live Feed + 5-Step Defense Pipeline (Left) + 4 Quick Action Tabs (Right) */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-end justify-between gap-3">
        <div className="flex flex-col gap-2.5 max-w-2xl">
          <div className="hidden md:block">
            <LiveSessionFeedHud compact />
          </div>

          {/* Bottom-Left: 5-Step Defense Pipeline + Live Simulation Controls */}
          <div className="pointer-events-auto rounded-2xl bg-white/85 backdrop-blur-xl border border-white/90 shadow-[0_14px_36px_rgba(15,23,42,0.1)] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
              <span className="text-xs font-extrabold text-[#0F172A]">
                Quy trình Phòng thủ 5 bước
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => triggerChatSimulation("safe", 5)}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-bold transition"
              >
                👤 Khách thật
              </button>
              <button
                type="button"
                onClick={() => triggerChatSimulation("attack", 92)}
                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white border border-amber-200 text-[10px] font-bold transition"
              >
                👾 Tấn công
              </button>
              <button
                type="button"
                onClick={() => triggerChatSimulation("banned", 100)}
                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-[10px] font-bold transition"
              >
                🚨 BAN 24H
              </button>
              <button
                type="button"
                onClick={resetSimulation}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#475569] text-[10px] font-bold transition"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {DEFENSE_STEPS.map((st) => {
              const isActive = st.activeOn.includes(simState.phase);
              return (
                <div
                  key={st.num}
                  className={`rounded-xl px-2.5 py-2 border text-center transition ${
                    isActive
                      ? "bg-[#2563EB] text-white border-[#2563EB] shadow-sm"
                      : "bg-slate-50/90 text-[#475569] border-slate-200/80"
                  }`}
                >
                  <div
                    className={`text-[9px] font-mono font-bold ${
                      isActive ? "text-sky-200" : "text-[#2563EB]"
                    }`}
                  >
                    {st.num}
                  </div>
                  <div className="text-[11px] font-bold truncate">
                    {st.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </div>

        {/* Bottom-Right: 4 Quick Action Tabs */}
        <div className="pointer-events-auto rounded-2xl bg-white/85 backdrop-blur-xl border border-white/90 shadow-[0_14px_36px_rgba(15,23,42,0.1)] p-3.5 w-full xl:w-96 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#0F172A]">
              Thao tác nhanh
            </span>
            <Link
              href="/portal?tab=logs"
              className="text-[11px] font-bold text-[#2563EB] hover:underline"
            >
              Mở rộng ›
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/portal?tab=logs"
              className="rounded-xl bg-slate-50/90 hover:bg-blue-50 border border-slate-200/80 p-2.5 flex items-center justify-between transition group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#0F172A]">
                    Nhật ký
                  </div>
                  <div className="text-[10px] text-[#64748B] truncate">
                    {totalEvents} sự kiện
                  </div>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#2563EB]" />
            </Link>

            <Link
              href="/portal?tab=canaries"
              className="rounded-xl bg-slate-50/90 hover:bg-blue-50 border border-slate-200/80 p-2.5 flex items-center justify-between transition group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Radar className="h-4 w-4 text-indigo-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#0F172A]">
                    Canary
                  </div>
                  <div className="text-[10px] text-[#64748B] truncate">
                    {triggeredCanaries} cắn câu
                  </div>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#2563EB]" />
            </Link>

            <Link
              href="/projects"
              className="rounded-xl bg-slate-50/90 hover:bg-blue-50 border border-slate-200/80 p-2.5 flex items-center justify-between transition group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound className="h-4 w-4 text-[#2563EB] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#0F172A]">
                    Dự án
                  </div>
                  <div className="text-[10px] text-[#64748B] truncate">
                    {projectCount} dự án
                  </div>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#2563EB]" />
            </Link>

            <Link
              href="/playground"
              className="rounded-xl bg-blue-50/90 hover:bg-[#2563EB] border border-blue-200 p-2.5 flex items-center justify-between transition group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FlaskConical className="h-4 w-4 text-[#2563EB] group-hover:text-white shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#2563EB] group-hover:text-white">
                    Thử nghiệm
                  </div>
                  <div className="text-[10px] text-blue-600/80 group-hover:text-white/80 truncate">
                    Diễn hoạt 3D
                  </div>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-[#2563EB] group-hover:text-white" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

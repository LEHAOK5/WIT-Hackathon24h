"use client";

import React, { useState } from "react";
import {
  Activity,
  Bell,
  BrainCircuit,
  Code2,
  Database,
  Globe,
  Lock,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from "lucide-react";

interface FunnelStage {
  id: number;
  title: string;
  subtitle: string;
  pills?: string[];
  widthClass: string;
}

const FUNNEL_STAGES: FunnelStage[] = [
  {
    id: 1,
    title: "1. AI Context Assessment",
    subtitle: "Đọc ngữ cảnh hội thoại, phân biệt chính xác người dùng thật và hacker.",
    pills: ["Reverse Proxy", "Semantic Risk 0–100", "Gemini 2.5", "Zero Keyword Lock"],
    widthClass: "w-full max-w-[420px]",
  },
  {
    id: 2,
    title: "2. Multi-Stage Honeypot",
    subtitle: "Đánh lừa 3 tầng tự nhiên, giữ chân kẻ tấn công để thu thập mục tiêu.",
    pills: ["Tầng 1: Từ chối khéo", "Tầng 2: Mồi nhử", "Tầng 3: Khóa phiên"],
    widthClass: "w-[90%] max-w-[380px]",
  },
  {
    id: 3,
    title: "3. Canary Forensics",
    subtitle: "Dẫn dụ hacker tải/mở tệp giả để thu thập IP thật, GeoIP & thiết bị.",
    pills: ["HTML Beacon", "CSV/JSON Decoy", "Honey API Key"],
    widthClass: "w-[80%] max-w-[340px]",
  },
  {
    id: 4,
    title: "4. Guard.js Toàn Website",
    subtitle: "Tự động khóa toàn bộ website của bạn với thiết bị & IP đã bị ban.",
    pills: ["HTTP 403 Lockout", "Upstash Redis", "1-Click Unban"],
    widthClass: "w-[70%] max-w-[300px]",
  },
];

const INPUT_SOURCES = [
  {
    label: "Web & Livechat",
    icons: [Globe, Code2],
  },
  {
    label: "OpenAI SDK / API",
    icons: [Terminal, BrainCircuit],
  },
  {
    label: "Internal & Admin",
    icons: [Lock, ShieldAlert],
  },
];

const SIDE_TECH_NODES = [
  { label: "Gemini AI", icon: BrainCircuit, color: "text-[#365DFF]" },
  { label: "Upstash Redis", icon: Database, color: "text-rose-500" },
  { label: "Canary Beacon", icon: Radar, color: "text-amber-500" },
  { label: "Telegram Alerts", icon: Bell, color: "text-sky-500" },
];

export function DefenseFunnelDiagram() {
  const [activeStage, setActiveStage] = useState<number>(1);
  const currentStage =
    FUNNEL_STAGES.find((s) => s.id === activeStage) || FUNNEL_STAGES[0];

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#F4F8FD] via-[#FFFFFF] to-[#EEF2FF]/70 border border-[var(--color-border)] p-5 sm:p-8 shadow-saas overflow-hidden select-none">
      {/* Subtle grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(54, 93, 255, 0.25) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Main Funnel Column */}
        <div className="lg:col-span-9 flex flex-col items-center">
          {/* Top 3 Input Channels */}
          <div className="w-full max-w-[440px] grid grid-cols-3 gap-3 pb-2 relative">
            {INPUT_SOURCES.map((src, i) => (
              <div key={src.label} className="flex flex-col items-center text-center">
                <div className="flex items-center -space-x-1.5 mb-1.5">
                  {src.icons.map((Icon, j) => (
                    <div
                      key={j}
                      className="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[#365DFF]"
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  ))}
                </div>
                <span className="text-[11px] font-bold text-[#0F172A] leading-tight">
                  {src.label}
                </span>
                {/* Connector line down to funnel with animated dot */}
                <div className="relative h-7 w-full flex justify-center mt-1">
                  <svg
                    viewBox="0 0 20 28"
                    className="w-5 h-7 overflow-visible"
                    aria-hidden="true"
                  >
                    <line
                      x1="10"
                      y1="0"
                      x2="10"
                      y2="28"
                      stroke="#93C5FD"
                      strokeWidth="1.5"
                    />
                    <circle r="2.8" fill="#365DFF">
                      <animateMotion
                        dur={`${1.8 + i * 0.35}s`}
                        repeatCount="indefinite"
                        path="M 10 0 L 10 28"
                      />
                    </circle>
                  </svg>
                </div>
              </div>
            ))}
          </div>

          {/* 4 Stacked 3D Cylindrical Funnel Stages */}
          <div className="w-full flex flex-col items-center space-y-2.5">
            {FUNNEL_STAGES.map((stage) => {
              const isActive = stage.id === activeStage;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStage(stage.id)}
                  onMouseEnter={() => setActiveStage(stage.id)}
                  className={`${stage.widthClass} group relative text-left transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#365DFF] rounded-2xl`}
                >
                  {/* 3D Cylinder Top Ellipse */}
                  <div
                    className={`relative rounded-[22px] px-5 py-4 transition-all duration-300 border ${
                      isActive
                        ? "bg-gradient-to-b from-[#4F73FF] via-[#365DFF] to-[#2A4AD6] text-white border-[#5B7BFF] shadow-[0_14px_30px_rgba(54,93,255,0.32)] scale-[1.02]"
                        : "bg-gradient-to-b from-[#EEF2FF] via-[#E2E8FF] to-[#D4DEFF] text-[#0F172A] border-[#CBD5E1]/70 shadow-[0_6px_16px_rgba(15,23,42,0.05)] hover:border-[#365DFF]/50"
                    }`}
                  >
                    {/* Top glossy rim highlight */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-3 top-1 h-2.5 rounded-full ${
                        isActive ? "bg-white/25" : "bg-white/70"
                      }`}
                    />

                    <div className="relative text-center space-y-1.5">
                      <div className="text-xs sm:text-sm font-extrabold tracking-tight">
                        {stage.title}
                      </div>

                      {isActive && stage.pills && (
                        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                          {stage.pills.map((pill) => (
                            <span
                              key={pill}
                              className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-semibold text-white/95"
                            >
                              {pill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Downward flow arrow + Bottom Output Pill */}
          <div className="flex flex-col items-center pt-1">
            <svg
              viewBox="0 0 24 28"
              className="w-6 h-7 overflow-visible"
              aria-hidden="true"
            >
              <line
                x1="12"
                y1="0"
                x2="12"
                y2="24"
                stroke="#365DFF"
                strokeWidth="1.8"
              />
              <path
                d="M 7 19 L 12 25 L 17 19"
                fill="none"
                stroke="#365DFF"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle r="3" fill="#365DFF">
                <animateMotion
                  dur="1.6s"
                  repeatCount="indefinite"
                  path="M 12 0 L 12 24"
                />
              </circle>
            </svg>

            <div className="mt-1 inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white border border-slate-200 shadow-[0_10px_28px_rgba(54,93,255,0.14)]">
              <span className="w-7 h-7 rounded-full bg-[#365DFF] text-white flex items-center justify-center">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="text-xs sm:text-sm font-extrabold tracking-wide text-[#0F172A] uppercase">
                AN TOÀN TUYỆT ĐỐI
              </span>
            </div>
          </div>
        </div>

        {/* Right Vertical Dashed Bus + Tech Nodes + Core Pill */}
        <div className="lg:col-span-3 flex flex-col items-center lg:items-end justify-between h-full py-2 gap-4">
          <div className="relative flex flex-row lg:flex-col items-center gap-3.5">
            {/* Vertical dashed line on desktop */}
            <svg
              viewBox="0 0 4 220"
              className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-2 bottom-2 w-1 h-[calc(100%-16px)] pointer-events-none"
              aria-hidden="true"
            >
              <line
                x1="2"
                y1="0"
                x2="2"
                y2="220"
                stroke="#365DFF"
                strokeWidth="1.6"
                strokeDasharray="4 5"
                opacity="0.55"
              />
              <circle r="3" fill="#365DFF">
                <animateMotion
                  dur="2.8s"
                  repeatCount="indefinite"
                  path="M 2 0 L 2 220"
                />
              </circle>
            </svg>

            {SIDE_TECH_NODES.map((node) => {
              const Icon = node.icon;
              return (
                <div
                  key={node.label}
                  title={node.label}
                  className="relative z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center hover:scale-110 hover:border-[#365DFF] transition-transform"
                >
                  <Icon className={`h-4 w-4 ${node.color}`} />
                </div>
              );
            })}
          </div>

          {/* Bottom-Right Active Core Badge */}
          <div className="rounded-2xl bg-gradient-to-r from-[#365DFF] to-[#2563EB] text-white px-4 py-3 shadow-[0_12px_28px_rgba(54,93,255,0.32)] flex items-center gap-2.5 w-full lg:w-auto">
            <span className="w-7 h-7 rounded-full bg-white text-[#365DFF] flex items-center justify-center shrink-0">
              <Activity className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold leading-tight">
                WIT-Gate Core
              </div>
              <div className="text-[10px] font-mono text-white/85 truncate">
                POST /v1/chat/completions
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Stage Description Bar */}
      <div className="relative z-10 mt-6 pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="font-bold text-[#0F172A]">
          <span className="text-[#365DFF] mr-1.5">Đang xem:</span>
          {currentStage.title}
        </div>
        <div className="text-[#475569]">{currentStage.subtitle}</div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import {
  Activity,
  Bell,
  BrainCircuit,
  Code2,
  Database,
  Globe,
  Info,
  Lock,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  UserCheck,
} from "lucide-react";

interface CylinderStage {
  id: number;
  stepLabel: string;
  title: string;
  explanation: string;
  tags: string[];
  cx: number;
  yTop: number;
  height: number;
  rx: number;
  ry: number;
}

const CX = 250;

const STAGES: CylinderStage[] = [
  {
    id: 1,
    stepLabel: "Bước 1 / 4",
    title: "1. AI Context Assessment",
    explanation:
      "Đọc toàn bộ lịch sử hội thoại theo ngữ cảnh để chấm điểm rủi ro 0–100, phân biệt chính xác khách hàng thật và kẻ tấn công (độ trễ < 15ms).",
    tags: ["Reverse Proxy", "Semantic Risk 0–100", "Gemini 2.5"],
    cx: CX,
    yTop: 120,
    height: 48,
    rx: 162,
    ry: 11,
  },
  {
    id: 2,
    stepLabel: "Bước 2 / 4",
    title: "2. Multi-Stage Honeypot",
    explanation:
      "Chuyển hướng mượt sang AI đóng thế 3 tầng: từ chối khéo ở tầng 1, tung dữ liệu giả ở tầng 2 và khóa phiên 24h ở tầng 3.",
    tags: ["Từ chối khéo", "Tạo mồi nhử", "Khóa phiên 24h"],
    cx: CX,
    yTop: 196,
    height: 46,
    rx: 145,
    ry: 10,
  },
  {
    id: 3,
    stepLabel: "Bước 3 / 4",
    title: "3. Canary Forensics",
    explanation:
      "Nhúng HTML/CSV/JSON Beacon & Honey API Key vào tệp mồi. Khi kẻ tấn công mở tệp, hệ thống bắt ngay IP thật, GeoIP và thiết bị.",
    tags: ["HTML Beacon", "Bắt IP thật", "GeoIP & Thiết bị"],
    cx: CX,
    yTop: 270,
    height: 46,
    rx: 128,
    ry: 9.5,
  },
  {
    id: 4,
    stepLabel: "Bước 4 / 4",
    title: "4. Guard.js Toàn Website",
    explanation:
      "Đồng bộ lệnh khóa Device ID + IP thật lên Upstash Redis & Supabase, chặn toàn màn hình HTTP 403 trên mọi trang của website.",
    tags: ["HTTP 403 Lockout", "Upstash Redis", "1-Click Unban"],
    cx: CX,
    yTop: 344,
    height: 46,
    rx: 112,
    ry: 9,
  },
];

const RIGHT_BUS_X = 528;

const TECH_NODES = [
  { id: "gemini", y: 150, icon: BrainCircuit, color: "text-[#365DFF]", label: "Gemini AI" },
  { id: "redis", y: 218, icon: Database, color: "text-rose-500", label: "Upstash Redis" },
  { id: "canary", y: 286, icon: Radar, color: "text-amber-500", label: "Canary Beacon" },
  { id: "telegram", y: 354, icon: Bell, color: "text-sky-500", label: "Telegram Alerts" },
];

function buildCylinderBodyPath(cx: number, yTop: number, height: number, rx: number, ry: number) {
  const xLeft = cx - rx;
  const xRight = cx + rx;
  const yBot = yTop + height;
  return `M ${xLeft} ${yTop} L ${xLeft} ${yBot} A ${rx} ${ry} 0 0 0 ${xRight} ${yBot} L ${xRight} ${yTop} A ${rx} ${ry} 0 0 1 ${xLeft} ${yTop} Z`;
}

export function DefenseFunnelDiagram() {
  const [activeId, setActiveId] = useState<number>(1);
  const currentStage = STAGES.find((s) => s.id === activeId) || STAGES[0];

  return (
    <div className="relative w-full max-w-[650px] mx-auto select-none">
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-12 top-24 bottom-24 rounded-full bg-gradient-to-b from-[#365DFF]/10 via-[#29B6F6]/10 to-transparent blur-3xl"
      />

      {/* Main SVG Architecture Diagram */}
      <div className="relative">
        <svg
          viewBox="0 0 640 492"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Sơ đồ quy trình vận hành 4 tầng của WIT-Gate"
        >
          <defs>
            {/* Active Cylinder Gradient */}
            <linearGradient id="cylActiveBody" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2A4AD6" />
              <stop offset="50%" stopColor="#365DFF" />
              <stop offset="100%" stopColor="#4F73FF" />
            </linearGradient>
            <linearGradient id="cylActiveTop" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#7C96FF" />
              <stop offset="100%" stopColor="#4F73FF" />
            </linearGradient>

            {/* Inactive Cylinder Gradients */}
            <linearGradient id="cylSoftBody" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#DCE5FF" />
              <stop offset="50%" stopColor="#EBF0FF" />
              <stop offset="100%" stopColor="#DCE5FF" />
            </linearGradient>
            <linearGradient id="cylSoftTop" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F1F5FF" />
            </linearGradient>

            <filter id="cylShadow" x="-15%" y="-15%" width="130%" height="150%">
              <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#365DFF" floodOpacity="0.18" />
            </filter>
            <filter id="cylSoftShadow" x="-15%" y="-15%" width="130%" height="150%">
              <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.06" />
            </filter>
          </defs>

          {/* Top Horizontal Dashed Bus + Right Vertical Dashed Bus */}
          <path
            d={`M 95 14 L ${RIGHT_BUS_X} 14 L ${RIGHT_BUS_X} 432`}
            fill="none"
            stroke="#365DFF"
            strokeWidth="1.4"
            strokeDasharray="4 4"
            opacity="0.65"
          />

          {/* Top 3 Input Drops from Bus */}
          {[95, 250, 405].map((x, idx) => (
            <g key={x}>
              <circle cx={x} cy={14} r="3" fill="#365DFF" />
              <line
                x1={x}
                y1={14}
                x2={x}
                y2={32}
                stroke="#365DFF"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.65"
              />
              {/* Converging lines from input labels to Cylinder 1 */}
              <line
                x1={x}
                y1={84}
                x2={idx === 0 ? 195 : idx === 2 ? 305 : 250}
                y2={116}
                stroke="#93C5FD"
                strokeWidth="1.2"
              />
              <circle r="2.6" fill="#365DFF">
                <animateMotion
                  dur={`${1.9 + idx * 0.3}s`}
                  repeatCount="indefinite"
                  path={`M ${x} 84 L ${idx === 0 ? 195 : idx === 2 ? 305 : 250} 116`}
                />
              </circle>
            </g>
          ))}

          {/* Animated Data Packet along Top & Right Bus */}
          <circle r="3.5" fill="#365DFF">
            <animateMotion
              dur="4.2s"
              repeatCount="indefinite"
              path={`M 95 14 L ${RIGHT_BUS_X} 14 L ${RIGHT_BUS_X} 432`}
            />
          </circle>

          {/* Horizontal Dashed Branches from Cylinders to Right Bus */}
          {STAGES.map((st) => {
            const yMid = st.yTop + st.height * 0.55;
            const xStart = st.cx + st.rx;
            const isActive = st.id === activeId;
            return (
              <g key={`branch-${st.id}`}>
                <line
                  x1={xStart}
                  y1={yMid}
                  x2={RIGHT_BUS_X}
                  y2={yMid}
                  stroke="#365DFF"
                  strokeWidth={isActive ? "1.6" : "1.2"}
                  strokeDasharray="3 4"
                  opacity={isActive ? 0.95 : 0.45}
                />
                <circle
                  cx={RIGHT_BUS_X}
                  cy={yMid}
                  r={isActive ? "3.8" : "2.8"}
                  fill="#365DFF"
                />
              </g>
            );
          })}

          {/* Inter-stage vertical connectors */}
          {STAGES.slice(0, -1).map((st, idx) => {
            const next = STAGES[idx + 1];
            const y1 = st.yTop + st.height + st.ry;
            const y2 = next.yTop;
            return (
              <g key={`conn-${st.id}`}>
                <line
                  x1={CX}
                  y1={y1}
                  x2={CX}
                  y2={y2}
                  stroke="#60A5FA"
                  strokeWidth="1.4"
                />
                <circle cx={CX} cy={(y1 + y2) / 2} r="2.8" fill="#365DFF" />
              </g>
            );
          })}

          {/* 4 True 3D Geometric Cylinders */}
          {STAGES.map((st) => {
            const isActive = st.id === activeId;
            const bodyPath = buildCylinderBodyPath(
              st.cx,
              st.yTop,
              st.height,
              st.rx,
              st.ry
            );
            return (
              <g
                key={st.id}
                onMouseEnter={() => setActiveId(st.id)}
                onClick={() => setActiveId(st.id)}
                className="cursor-pointer"
                filter={isActive ? "url(#cylShadow)" : "url(#cylSoftShadow)"}
              >
                {/* Cylinder Body */}
                <path
                  d={bodyPath}
                  fill={isActive ? "url(#cylActiveBody)" : "url(#cylSoftBody)"}
                  stroke={isActive ? "#365DFF" : "#CBD5E1"}
                  strokeWidth="0.8"
                />
                {/* Cylinder Top Cap Ellipse */}
                <ellipse
                  cx={st.cx}
                  cy={st.yTop}
                  rx={st.rx}
                  ry={st.ry}
                  fill={isActive ? "url(#cylActiveTop)" : "url(#cylSoftTop)"}
                  stroke={isActive ? "#7C96FF" : "#E2E8F0"}
                  strokeWidth="0.9"
                />
                {/* Stage Title (cleanly centered, never overflows) */}
                <text
                  x={st.cx}
                  y={st.yTop + st.height * 0.58 + 3}
                  textAnchor="middle"
                  fill={isActive ? "#FFFFFF" : "#0F172A"}
                  fontSize="13.5"
                  fontWeight="800"
                  style={{ fontFamily: "var(--font-be-vietnam), sans-serif" }}
                >
                  {st.title}
                </text>
              </g>
            );
          })}

          {/* Bottom Downward Arrow to Output Pill */}
          <line
            x1={CX}
            y1={399}
            x2={CX}
            y2={434}
            stroke="#365DFF"
            strokeWidth="1.6"
          />
          <path
            d={`M ${CX - 5} 429 L ${CX} 436 L ${CX + 5} 429`}
            fill="none"
            stroke="#365DFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle r="3" fill="#365DFF">
            <animateMotion
              dur="1.5s"
              repeatCount="indefinite"
              path={`M ${CX} 399 L ${CX} 434`}
            />
          </circle>
        </svg>

        {/* HTML Overlay: Top 3 Input Channel Badges */}
        <div className="pointer-events-none absolute top-[34px] left-0 right-0 grid grid-cols-3 max-w-[460px] mx-auto lg:mx-0 lg:left-[18px]">
          {[
            { label: "Web & Livechat", icons: [Globe, Code2] },
            { label: "OpenAI SDK / API", icons: [Terminal, BrainCircuit] },
            { label: "Internal & Admin", icons: [Lock, ShieldAlert] },
          ].map((item) => (
            <div key={item.label} className="flex flex-col items-center text-center">
              <div className="flex items-center -space-x-1.5">
                {item.icons.map((Icon, i) => (
                  <div
                    key={i}
                    className="w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[#365DFF]"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                ))}
              </div>
              <span className="mt-1 text-[10px] sm:text-[11px] font-bold text-[#0F172A] whitespace-nowrap">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {/* Left Floating Guard Icon beside Cylinder 1 */}
        <div
          aria-hidden="true"
          className="hidden sm:flex absolute left-[2%] top-[27%] w-9 h-9 rounded-full bg-white border border-slate-200 shadow-md items-center justify-center text-[#365DFF]"
        >
          <UserCheck className="h-4 w-4" />
        </div>

        {/* Right Floating Tech Icons along the Right Vertical Bus */}
        {TECH_NODES.map((node) => {
          const Icon = node.icon;
          const topPct = (node.y / 492) * 100;
          return (
            <div
              key={node.id}
              title={node.label}
              style={{ top: `${topPct}%`, right: "2%" }}
              className="hidden sm:flex absolute -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm items-center justify-center hover:scale-110 hover:border-[#365DFF] transition-transform"
            >
              <Icon className={`h-4 w-4 ${node.color}`} />
            </div>
          );
        })}

        {/* Bottom Left Output Pill: AN TOÀN TUYỆT ĐỐI */}
        <div className="mt-2 sm:mt-0 sm:absolute sm:bottom-1 sm:left-[39%] sm:-translate-x-1/2 flex justify-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 shadow-[0_8px_24px_rgba(54,93,255,0.14)]">
            <span className="w-6 h-6 rounded-full bg-[#365DFF] text-white flex items-center justify-center">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-extrabold tracking-wide text-[#0F172A] uppercase whitespace-nowrap">
              AN TOÀN TUYỆT ĐỐI
            </span>
          </div>
        </div>

        {/* Bottom Right Core Pill: WIT-Gate Core */}
        <div className="mt-3 sm:mt-0 sm:absolute sm:bottom-0 sm:right-0 flex justify-center">
          <div className="rounded-2xl bg-gradient-to-r from-[#365DFF] to-[#2563EB] text-white px-4 py-2.5 shadow-[0_12px_28px_rgba(54,93,255,0.32)] flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-white text-[#365DFF] flex items-center justify-center shrink-0">
              <Activity className="h-3.5 w-3.5" />
            </span>
            <div>
              <div className="text-xs font-extrabold leading-tight">
                WIT-Gate Core
              </div>
              <div className="text-[10px] font-mono text-white/90 whitespace-nowrap">
                POST /v1/chat/completions
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Step Note Card (updates when hovering/clicking any cylinder) */}
      <div className="mt-5 rounded-2xl bg-white/95 backdrop-blur-sm border border-[#365DFF]/20 p-4 shadow-[0_8px_24px_rgba(54,93,255,0.08)] transition-all">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-[#EEF2FF] text-[#365DFF] flex items-center justify-center shrink-0 mt-0.5">
            <Info className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-[#0F172A]">
                <span className="text-[#365DFF] mr-1.5">{currentStage.stepLabel} ·</span>
                {currentStage.title.replace(/^\d+\.\s*/, "")}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {currentStage.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#365DFF] font-mono text-[10px] font-bold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <p className="text-xs text-[#475569] leading-[1.6]">
              {currentStage.explanation}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

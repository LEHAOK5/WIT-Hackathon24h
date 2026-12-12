"use client";

import React, { useState } from "react";
import {
  BrainCircuit,
  Lock,
  Radar,
  ShieldAlert,
  Terminal,
} from "lucide-react";

interface HubNode {
  id: string;
  title: string;
  subtitle: string;
  angleDeg: number; // 0 = top (12 o'clock)
  icon: React.ComponentType<{ className?: string }>;
  duration: string;
  delay: string;
}

const HUB_NODES: HubNode[] = [
  {
    id: "proxy",
    title: "REVERSE PROXY",
    subtitle: "Cổng OpenAI SDK",
    angleDeg: 0,
    icon: Terminal,
    duration: "2.8s",
    delay: "0s",
  },
  {
    id: "cognitive",
    title: "COGNITIVE AI",
    subtitle: "Phân tích ngữ cảnh",
    angleDeg: 72,
    icon: BrainCircuit,
    duration: "3.1s",
    delay: "0.6s",
  },
  {
    id: "canary",
    title: "CANARY FORENSICS",
    subtitle: "Truy vết IP & thiết bị",
    angleDeg: 144,
    icon: Radar,
    duration: "2.6s",
    delay: "1.2s",
  },
  {
    id: "ban",
    title: "DEVICE BAN",
    subtitle: "Khóa cứng guard.js",
    angleDeg: 216,
    icon: Lock,
    duration: "3.3s",
    delay: "0.4s",
  },
  {
    id: "honeypot",
    title: "HONEYPOT",
    subtitle: "Đánh lừa 3 tầng",
    angleDeg: 288,
    icon: ShieldAlert,
    duration: "2.9s",
    delay: "1.6s",
  },
];

// Coordinates in a 520x520 SVG viewBox centered at (260, 260)
const CX = 260;
const CY = 260;
const ORBIT_R = 174;

function getNodePos(angleDeg: number, radius = ORBIT_R) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY + radius * Math.sin(rad),
  };
}

export function OrbitalDefenseHub() {
  const [activeId, setActiveId] = useState<string>("cognitive");
  const activeNode =
    HUB_NODES.find((n) => n.id === activeId) || HUB_NODES[1];

  return (
    <div className="relative w-full max-w-[500px] mx-auto aspect-square select-none">
      {/* Ambient soft blue glow behind center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[22%] rounded-full bg-gradient-to-br from-[#2563EB]/20 via-[#29B6F6]/20 to-transparent blur-2xl"
      />

      {/* SVG Orbital Rings, Radial Dashed Spokes & Traveling Data Pulses */}
      <svg
        viewBox="0 0 520 520"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="hubCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.4" />
            <stop offset="65%" stopColor="#2563EB" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </radialGradient>
          <filter id="dotGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Soft halo under central orb */}
        <circle cx={CX} cy={CY} r="108" fill="url(#hubCoreGlow)" />

        {/* Outer rotating dashed ring */}
        <g className="animate-orbit-slow">
          <circle
            cx={CX}
            cy={CY}
            r={ORBIT_R}
            fill="none"
            stroke="#93C5FD"
            strokeWidth="1.4"
            strokeDasharray="3 7"
            opacity="0.7"
          />
        </g>

        {/* Inner counter-rotating dashed ring */}
        <g className="animate-orbit-reverse">
          <circle
            cx={CX}
            cy={CY}
            r="120"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth="1.25"
            strokeDasharray="2 6"
            opacity="0.8"
          />
        </g>

        {/* Radial dashed spokes + glowing blue data packets */}
        {HUB_NODES.map((node) => {
          const end = getNodePos(node.angleDeg, ORBIT_R);
          const start = getNodePos(node.angleDeg, 68);
          const pathD = `M ${start.x.toFixed(1)} ${start.y.toFixed(
            1
          )} L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
          const isActive = node.id === activeId;

          return (
            <g key={node.id}>
              <path
                d={pathD}
                fill="none"
                stroke={isActive ? "#2563EB" : "#93C5FD"}
                strokeWidth={isActive ? "1.8" : "1.3"}
                strokeDasharray="3 5"
                opacity={isActive ? 0.9 : 0.65}
              />
              {/* Traveling glowing blue dot */}
              <circle
                r={isActive ? "4.5" : "3.5"}
                fill={isActive ? "#2563EB" : "#38BDF8"}
                filter="url(#dotGlow)"
              >
                <animateMotion
                  dur={node.duration}
                  begin={node.delay}
                  repeatCount="indefinite"
                  path={pathD}
                />
              </circle>
            </g>
          );
        })}
      </svg>

      {/* Center Glowing AI Core Sphere */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center">
        {/* Outer translucent ring */}
        <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-sky-100/70 border border-sky-200/90 flex items-center justify-center shadow-[0_0_40px_rgba(37,99,235,0.22)]">
          {/* Inner vibrant gradient sphere */}
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-[#29B6F6] via-[#2563EB] to-[#1565C0] text-white flex flex-col items-center justify-center shadow-[inset_0_2px_10px_rgba(255,255,255,0.45),0_12px_28px_rgba(21,101,192,0.38)]">
            <span className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-none">
              AI
            </span>
            <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase mt-1 text-white/95">
              WIT-GATE
            </span>
          </div>
        </div>
      </div>

      {/* 5 Satellite Nodes */}
      {HUB_NODES.map((node) => {
        const Icon = node.icon;
        const pos = getNodePos(node.angleDeg, ORBIT_R);
        const leftPct = (pos.x / 520) * 100;
        const topPct = (pos.y / 520) * 100;
        const isActive = node.id === activeId;

        return (
          <button
            key={node.id}
            type="button"
            onMouseEnter={() => setActiveId(node.id)}
            onClick={() => setActiveId(node.id)}
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
            }}
            className="group absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center text-center focus:outline-none"
          >
            {/* Outer white halo + circular icon card */}
            <div
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white flex items-center justify-center transition-all duration-300 ${
                isActive
                  ? "ring-4 ring-sky-100 border-2 border-[#2563EB] shadow-[0_10px_28px_rgba(37,99,235,0.24)] scale-110"
                  : "ring-4 ring-slate-100/90 border border-slate-200/80 shadow-[0_6px_20px_rgba(15,23,42,0.08)] group-hover:scale-105 group-hover:border-[#2563EB]"
              }`}
            >
              <Icon
                className={`h-5 w-5 transition-colors ${
                  isActive
                    ? "text-[#2563EB]"
                    : "text-[#1565C0] group-hover:text-[#2563EB]"
                }`}
              />
            </div>

            {/* Label below node */}
            <div className="mt-2 px-2 py-0.5 rounded-lg bg-white/85 backdrop-blur-sm">
              <div
                className={`text-[10px] sm:text-[11px] font-extrabold tracking-wide uppercase whitespace-nowrap ${
                  isActive ? "text-[#2563EB]" : "text-[#0F172A]"
                }`}
              >
                {node.title}
              </div>
              <div className="text-[10px] text-[#64748B] whitespace-nowrap hidden sm:block">
                {node.subtitle}
              </div>
            </div>
          </button>
        );
      })}

      {/* Subtle active node status pill at bottom */}
      <div className="sr-only">{activeNode.title}</div>
    </div>
  );
}

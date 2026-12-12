"use client";

import React from "react";

interface TechBackgroundProps {
  variant?: "hero" | "subtle";
  className?: string;
}

export function TechBackground({
  variant = "hero",
  className = "",
}: TechBackgroundProps) {
  const isHero = variant === "hero";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden select-none ${className}`}
    >
      {/* Subtle Grid + Dot Pattern with 4-edge radial fade mask */}
      <div
        className={`absolute inset-0 ${isHero ? "opacity-30" : "opacity-20"}`}
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(37, 99, 235, 0.14) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(37, 99, 235, 0.14) 1px, transparent 1px),
            radial-gradient(circle, rgba(37, 99, 235, 0.28) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px, 48px 48px, 48px 48px",
          backgroundPosition: "0 0, 0 0, 0 0",
          maskImage:
            "radial-gradient(ellipse 78% 72% at 50% 45%, #000 35%, rgba(0,0,0,0.45) 68%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 78% 72% at 50% 45%, #000 35%, rgba(0,0,0,0.45) 68%, transparent 100%)",
        }}
      />

      {/* 3 Slow-Drifting Gradient Light Orbs (60fps transform-only) */}
      <div
        className={`animate-orb-1 absolute -top-24 -left-16 rounded-full blur-3xl ${
          isHero
            ? "w-[420px] h-[420px] bg-[#2563EB]/14"
            : "w-[320px] h-[320px] bg-[#2563EB]/10"
        }`}
      />
      <div
        className={`animate-orb-2 absolute top-10 right-[-80px] rounded-full blur-3xl ${
          isHero
            ? "w-[460px] h-[460px] bg-[#06B6D4]/14"
            : "w-[340px] h-[340px] bg-[#06B6D4]/10"
        }`}
      />
      {isHero && (
        <div className="animate-orb-3 absolute bottom-[-110px] left-1/3 w-[360px] h-[360px] rounded-full bg-[#29B6F6]/12 blur-3xl" />
      )}

      {/* Grid Beam Pulses (thin light streaks along grid lines) */}
      <div
        className="animate-beam-h absolute top-[96px] left-0 h-[1.5px] w-40 bg-gradient-to-r from-transparent via-[#2563EB]/55 to-transparent"
        style={{ animationDelay: "0s" }}
      />
      <div
        className="animate-beam-h absolute top-[240px] left-0 h-[1.5px] w-52 bg-gradient-to-r from-transparent via-[#06B6D4]/55 to-transparent"
        style={{ animationDelay: "4.2s" }}
      />
      {isHero && (
        <>
          <div
            className="animate-beam-v absolute top-0 left-[240px] w-[1.5px] h-36 bg-gradient-to-b from-transparent via-[#2563EB]/50 to-transparent"
            style={{ animationDelay: "1.5s" }}
          />
          <div
            className="animate-beam-v absolute top-0 right-[288px] w-[1.5px] h-44 bg-gradient-to-b from-transparent via-[#06B6D4]/50 to-transparent"
            style={{ animationDelay: "6s" }}
          />
        </>
      )}
    </div>
  );
}

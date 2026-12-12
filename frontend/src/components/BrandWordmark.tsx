"use client";

import React from "react";

interface BrandWordmarkProps {
  subtitle?: string;
  size?: "sm" | "md";
}

export function BrandWordmark({
  subtitle = "AI DEFENSE",
  size = "md",
}: BrandWordmarkProps) {
  const isSm = size === "sm";

  return (
    <div className="flex flex-col leading-none select-none">
      <div
        className={`font-extrabold tracking-[-0.02em] flex items-baseline ${
          isSm ? "text-[16px]" : "text-[19px]"
        }`}
      >
        <span className="text-[var(--color-text-heading,#0F172A)]">WIT</span>
        <span className="bg-gradient-to-r from-[#365DFF] to-[#29B6F6] bg-clip-text text-transparent">
          Gate
        </span>
      </div>
      {subtitle && (
        <span
          className={`font-bold uppercase tracking-[0.22em] text-[#64748B] ${
            isSm ? "text-[8.5px] mt-1" : "text-[9.5px] mt-1"
          }`}
        >
          {subtitle}
        </span>
      )}
    </div>
  );
}

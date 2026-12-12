"use client";

import React from "react";

interface HeroBannerProps {
  badge?: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export function HeroBanner({ badge, title, subtitle, actions }: HeroBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1565C0] via-[#1E88E5] to-[#29B6F6] text-white p-5 sm:p-6 shadow-[0_12px_30px_rgba(21,101,192,0.22)]">
      {/* Subtle translucent wave & circle decorations on the right */}
      <svg
        className="pointer-events-none absolute right-0 top-0 h-full w-64 opacity-20"
        viewBox="0 0 260 140"
        fill="none"
        preserveAspectRatio="none"
      >
        <circle cx="210" cy="30" r="65" fill="white" fillOpacity="0.35" />
        <circle cx="155" cy="115" r="45" fill="white" fillOpacity="0.25" />
        <path
          d="M30 140 C90 80, 170 110, 260 40 L260 140 Z"
          fill="white"
          fillOpacity="0.2"
        />
      </svg>

      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          {badge && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-[11px] font-bold tracking-wide uppercase">
              {badge}
            </span>
          )}
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
            {subtitle}
          </p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

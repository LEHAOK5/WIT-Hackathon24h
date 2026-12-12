"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, X } from "lucide-react";
import { ANNOUNCEMENT_DATA } from "@/data/landingData";

export function TopAnnouncementBar() {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <div className="relative z-50 bg-gradient-to-r from-[#1E3A8A] via-[#365DFF] to-[#2A4AD6] text-white text-xs">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 mx-auto">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider shrink-0">
            <Sparkles className="h-3 w-3" />
            {ANNOUNCEMENT_DATA.badge}
          </span>
          <p className="truncate font-medium text-white/95">
            {ANNOUNCEMENT_DATA.text}
          </p>
          <Link
            href={ANNOUNCEMENT_DATA.ctaHref}
            className="hidden sm:inline-flex items-center font-bold text-white underline underline-offset-4 hover:text-[#FFE0C2] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded"
          >
            {ANNOUNCEMENT_DATA.ctaLabel}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Đóng thanh thông báo"
          className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

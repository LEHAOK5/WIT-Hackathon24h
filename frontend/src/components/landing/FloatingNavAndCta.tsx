"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QUICK_NAV_SECTIONS } from "@/data/landingData";

export function FloatingNavAndCta() {
  const [activeId, setActiveId] = useState<string>("section-01");
  const [showBottomBar, setShowBottomBar] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setShowBottomBar(y > 520);

      let current = "section-01";
      for (const sec of QUICK_NAV_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 240) {
            current = sec.id;
          }
        }
      }
      setActiveId(current);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* Fixed Quick Section Navigator (01-06) */}
      <nav
        aria-label="Điều hướng nhanh theo mục"
        className="hidden xl:flex fixed right-4 top-1/2 -translate-y-1/2 z-30 flex-col gap-1.5 p-2 rounded-2xl bg-[var(--color-surface)]/90 backdrop-blur-md border border-[var(--color-border)] shadow-saas"
      >
        {QUICK_NAV_SECTIONS.map((sec) => {
          const isActive = activeId === sec.id;
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              title={`${sec.num} · ${sec.label}`}
              className={`group flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                isActive
                  ? "bg-[var(--color-primary)] text-white shadow-sm"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]"
              }`}
            >
              <span>{sec.num}</span>
              <span className="hidden group-hover:inline font-sans font-semibold whitespace-nowrap">
                {sec.label}
              </span>
            </a>
          );
        })}
      </nav>

      {/* Sticky Bottom CTA Bar (hidden at hero, appears after scroll) */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-[680px] transition-all duration-300 ${
          showBottomBar
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-6 pointer-events-none"
        }`}
      >
        <div className="rounded-2xl bg-[var(--color-surface)]/95 backdrop-blur-md border border-[var(--color-border)] shadow-saas-lg px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-[var(--color-text-heading)] truncate">
              Bảo vệ hệ thống AI của bạn trong 1 phút
            </div>
            <div className="text-[11px] text-[var(--color-text-muted)] truncate">
              Miễn phí · Không cần thẻ · Tương thích OpenAI SDK
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/playground"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-heading)] hover:bg-[var(--color-surface-alt)] transition"
            >
              Thử nghiệm
            </Link>
            <Link
              href="/portal"
              className="btn-cta-sheen inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold shadow-sm transition"
            >
              <span>Đăng ký ngay</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

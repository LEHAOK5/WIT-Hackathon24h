"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import {
  RISK_SOLUTIONS,
  RiskSolution,
  SHOWCASE_ROW_BOTTOM,
  SHOWCASE_ROW_TOP,
} from "@/data/landingData";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export function ShowcaseMarqueeSection() {
  const [selectedRisk, setSelectedRisk] =
    useState<RiskSolution["key"]>("injection");
  const activeSolution =
    RISK_SOLUTIONS.find((r) => r.key === selectedRisk) || RISK_SOLUTIONS[0];

  return (
    <section
      id="section-03"
      className="py-14 lg:py-24 bg-[var(--color-surface-alt)] border-b border-[var(--color-border)] overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
        <RevealOnScroll>
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[11px] font-mono font-bold uppercase tracking-widest">
              03 · LIVE SCENARIOS &amp; SHOWCASE
            </span>
            <h2 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold tracking-tight text-[var(--color-text-heading)] leading-tight">
              Hệ thống AI của bạn đang{" "}
              <span className="text-[var(--color-primary)]">đối mặt rủi ro nào?</span>
            </h2>
            <p className="text-base sm:text-lg text-[var(--color-text-body)] leading-relaxed">
              Chọn tình huống bên dưới để xem cơ chế đánh lừa, tạo mồi nhử và
              truy vết tự động của WIT-Gate.
            </p>
          </div>
        </RevealOnScroll>

        {/* Interactive Problem Selector */}
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2.5">
            {RISK_SOLUTIONS.map((item) => {
              const active = item.key === selectedRisk;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedRisk(item.key)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    active
                      ? "bg-[var(--color-primary)] text-white border-transparent shadow-[0_8px_20px_rgba(54,93,255,0.28)]"
                      : "bg-[var(--color-surface)] text-[var(--color-text-body)] border-[var(--color-border)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  }`}
                >
                  {item.pillLabel}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-saas p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--color-primary)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  GỢI Ý CƠ CHẾ PHÒNG THỦ
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${
                    activeSolution.statusTone === "danger"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}
                >
                  {activeSolution.statusLabel}
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--color-text-heading)]">
                {activeSolution.title}
              </h3>
              <p className="text-sm font-semibold text-[var(--color-text-heading)]">
                {activeSolution.summary}
              </p>
              <p className="text-sm text-[var(--color-text-body)] leading-relaxed">
                {activeSolution.howItWorks}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {activeSolution.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-lg bg-[var(--color-primary-light)] text-xs font-mono font-semibold text-[var(--color-primary)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] p-6 space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-text-muted)]">
                    KẾT QUẢ THỰC THI TỰ ĐỘNG
                  </div>
                  <div className="text-sm font-bold text-[var(--color-text-heading)]">
                    {activeSolution.actionStep}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--color-border)] flex flex-col gap-2.5">
                <Link
                  href="/playground"
                  className="btn-cta-sheen w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs sm:text-sm font-bold transition"
                >
                  <span>Thử ngay miễn phí trong Phòng Thử Nghiệm</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/portal"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-surface)] hover:bg-[var(--color-primary-light)] border border-[var(--color-border)] text-[var(--color-text-heading)] text-xs font-bold transition"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  <span>Xem log thực tế trên Command Center</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Direction Showcase Marquee (pauses on hover) */}
      <div className="mt-12 space-y-4 marquee-wrapper">
        {/* Row 1: Left -> Right */}
        <div className="relative overflow-hidden">
          <div className="animate-marquee gap-4 px-4">
            {[...SHOWCASE_ROW_TOP, ...SHOWCASE_ROW_TOP].map((card, i) => (
              <div
                key={`top-${card.tag}-${i}`}
                className="w-72 shrink-0 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-4 shadow-saas space-y-1.5"
              >
                <span className="inline-block px-2 py-0.5 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] font-mono text-[10px] font-bold">
                  {card.tag}
                </span>
                <div className="text-sm font-extrabold font-mono text-[var(--color-text-heading)] truncate">
                  {card.title}
                </div>
                <div className="text-xs text-[var(--color-text-body)]">
                  {card.meta}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Row 2: Right -> Left (Opposite direction) */}
        <div className="relative overflow-hidden">
          <div className="animate-marquee-reverse gap-4 px-4">
            {[...SHOWCASE_ROW_BOTTOM, ...SHOWCASE_ROW_BOTTOM].map((card, i) => (
              <div
                key={`bot-${card.tag}-${i}`}
                className="w-72 shrink-0 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-4 shadow-saas space-y-1.5"
              >
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#FF7A1A]/15 text-[#FF7A1A] font-mono text-[10px] font-bold">
                  {card.tag}
                </span>
                <div className="text-sm font-extrabold font-mono text-[var(--color-text-heading)] truncate">
                  {card.title}
                </div>
                <div className="text-xs text-[var(--color-text-body)]">
                  {card.meta}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10">
        <a
          href="#section-01"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded"
        >
          <span>Tiếp theo · Kiến trúc 3 trụ cột phòng thủ</span>
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  );
}

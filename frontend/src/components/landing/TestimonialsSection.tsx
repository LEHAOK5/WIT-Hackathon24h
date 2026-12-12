"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { TESTIMONIALS_DATA } from "@/data/landingData";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export function TestimonialsSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const total = TESTIMONIALS_DATA.length;
  const current = TESTIMONIALS_DATA[activeIdx];

  const handlePrev = () =>
    setActiveIdx((prev) => (prev - 1 + total) % total);
  const handleNext = () => setActiveIdx((prev) => (prev + 1) % total);

  return (
    <section
      id="section-05"
      className="py-14 lg:py-24 bg-[var(--color-surface-alt)] border-b border-[var(--color-border)]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12">
        <RevealOnScroll>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[11px] font-mono font-bold uppercase tracking-widest">
                05 · CUSTOMER STORIES
              </span>
              <h2 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold tracking-tight text-[var(--color-text-heading)] leading-tight">
                Đội ngũ kỹ thuật nói gì về{" "}
                <span className="text-[var(--color-primary)]">WIT-Gate?</span>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Đánh giá trước"
                className="w-10 h-10 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-heading)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] flex items-center justify-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Đánh giá tiếp theo"
                className="w-10 h-10 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-heading)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] flex items-center justify-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </RevealOnScroll>

        <div className="rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-saas p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="w-11 h-11 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
              <Quote className="h-5 w-5" />
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              {current.metric}
            </span>
          </div>

          <blockquote className="text-base sm:text-xl font-medium text-[var(--color-text-heading)] leading-relaxed">
            &ldquo;{current.quote}&rdquo;
          </blockquote>

          <div className="pt-4 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-extrabold text-[var(--color-text-heading)]">
                {current.author}
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                {current.role} · {current.company}
              </div>
            </div>

            {/* Pagination Dots */}
            <div className="flex items-center gap-2" role="tablist" aria-label="Chọn đánh giá">
              {TESTIMONIALS_DATA.map((item, idx) => (
                <button
                  key={item.author}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIdx}
                  aria-label={`Xem đánh giá của ${item.author}`}
                  onClick={() => setActiveIdx(idx)}
                  className={`h-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    idx === activeIdx
                      ? "w-7 bg-[var(--color-primary)]"
                      : "w-2.5 bg-slate-300 hover:bg-slate-400"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="pt-2">
          <a
            href="#section-06"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded"
          >
            <span>Tiếp theo · 06 Câu hỏi thường gặp</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

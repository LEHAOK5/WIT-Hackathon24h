"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FAQ_DATA } from "@/data/landingData";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="section-06"
      className="py-14 lg:py-24 bg-[var(--color-surface)] border-b border-[var(--color-border)]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
        <RevealOnScroll>
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[11px] font-mono font-bold uppercase tracking-widest">
              06 · FREQUENTLY ASKED QUESTIONS
            </span>
            <h2 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold tracking-tight text-[var(--color-text-heading)] leading-tight">
              Câu hỏi{" "}
              <span className="text-[var(--color-primary)]">thường gặp</span>
            </h2>
            <p className="text-base sm:text-lg text-[var(--color-text-body)] leading-relaxed">
              Giải đáp nhanh về tích hợp SDK, bảo mật ngữ cảnh và cơ chế khóa
              thiết bị.
            </p>
          </div>
        </RevealOnScroll>

        <div className="max-w-3xl space-y-3">
          {FAQ_DATA.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.question}
                className="rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden shadow-saas"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-[var(--color-text-heading)] hover:bg-[var(--color-surface-alt)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-primary)]"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--color-primary)] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-[var(--color-text-body)] leading-relaxed border-t border-[var(--color-border)]/60">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

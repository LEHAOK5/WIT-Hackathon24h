"use client";

import { CheckCircle2 } from "lucide-react";
import { PILLARS_DATA } from "@/data/landingData";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export function PillarsSection() {
  return (
    <section
      id="section-01"
      className="py-14 lg:py-24 bg-[var(--color-surface-alt)] border-b border-[var(--color-border)]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12">
        <RevealOnScroll>
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[11px] font-mono font-bold uppercase tracking-widest">
              01 · CORE ARCHITECTURE
            </span>
            <h2 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold tracking-tight text-[var(--color-text-heading)] leading-tight">
              Kiến trúc{" "}
              <span className="text-[var(--color-primary)]">3 trụ cột</span>{" "}
              bảo vệ AI toàn diện
            </h2>
            <p className="text-base sm:text-lg text-[var(--color-text-body)] leading-relaxed">
              Không chỉ chặn thụ động, WIT-Gate kết hợp phân tích ngữ cảnh, bẫy
              đánh lừa và truy vết thiết bị trong một luồng khép kín.
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PILLARS_DATA.map((pillar, idx) => (
            <RevealOnScroll key={pillar.num} delayMs={idx * 80}>
              <article className="h-full rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-7 shadow-saas flex flex-col justify-between space-y-6 hover:-translate-y-1 hover:border-[var(--color-primary)]/50 transition-all duration-300">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--color-primary)] bg-[var(--color-primary-light)] px-3 py-1 rounded-full">
                      {pillar.eyebrow}
                    </span>
                    <span className="text-2xl font-extrabold font-mono text-[var(--color-text-muted)]/60">
                      {pillar.num}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-[var(--color-text-heading)] leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[var(--color-text-body)] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>

                <ul className="space-y-2.5 pt-4 border-t border-[var(--color-border)]">
                  {pillar.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--color-text-body)]"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </RevealOnScroll>
          ))}
        </div>

        <div className="pt-2">
          <a
            href="#section-02"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded"
          >
            <span>Tiếp theo · 02 Tính năng cốt lõi</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

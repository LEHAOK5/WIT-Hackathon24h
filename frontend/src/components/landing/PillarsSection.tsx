"use client";

import { CheckCircle2, Cpu, Layers, ShieldAlert } from "lucide-react";
import { PILLARS_DATA } from "@/data/landingData";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { DefenseFunnelDiagram } from "@/components/landing/DefenseFunnelDiagram";

const PROCESS_ITEMS = [
  {
    num: "1. AI Context Assessment",
    desc: "Đọc ngữ cảnh hội thoại, phân biệt chính xác người dùng thật và hacker.",
    icon: Cpu,
    iconCls: "bg-sky-50 text-sky-600",
  },
  {
    num: "2. Multi-Stage Honeypot & Canary",
    desc: "Dẫn dụ hacker tải/mở tệp giả để thu thập IP thật, GeoIP, thiết bị.",
    icon: Layers,
    iconCls: "bg-amber-50 text-amber-600",
  },
  {
    num: "3. Guard.js Toàn Website",
    desc: "Tự động khóa toàn bộ website của bạn với thiết bị đã bị ban.",
    icon: ShieldAlert,
    iconCls: "bg-rose-50 text-rose-600",
  },
];

export function PillarsSection() {
  return (
    <section
      id="section-01"
      className="py-14 lg:py-24 bg-[var(--color-surface)] border-b border-[var(--color-border)]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-14">
        {/* Split: Left Process Summary (from Image 1) + Right 3D Funnel (from Image 2) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <RevealOnScroll className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[11px] font-mono font-bold uppercase tracking-widest">
                  01 · WIT-GATE CORE SYSTEM
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  ACTIVE
                </span>
              </div>

              <h2 className="text-[clamp(1.75rem,3.5vw,2.6rem)] font-extrabold tracking-tight text-[var(--color-text-heading)] leading-tight">
                Kiến trúc{" "}
                <span className="text-[var(--color-primary)]">
                  Phòng thủ Thời gian thực
                </span>
              </h2>
              <p className="text-sm sm:text-base text-[var(--color-text-body)] leading-relaxed">
                Luồng vận hành 4 tầng lọc thông minh biến mọi nỗ lực tấn công
                thành bằng chứng truy vết và khóa cứng thiết bị tức thì.
              </p>
            </div>

            <div className="space-y-3">
              {PROCESS_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.num}
                    className="rounded-2xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] p-4 flex items-start gap-3.5 hover:border-[var(--color-primary)]/40 transition"
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${item.iconCls}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-sm font-extrabold text-[var(--color-text-heading)]">
                        {item.num}
                      </div>
                      <p className="text-xs text-[var(--color-text-body)] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </RevealOnScroll>

          <RevealOnScroll className="lg:col-span-7" delayMs={100}>
            <DefenseFunnelDiagram />
          </RevealOnScroll>
        </div>

        {/* 3 Pillars Cards */}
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

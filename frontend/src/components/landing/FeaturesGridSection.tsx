"use client";

import { Bell, Lock, MapPin, ShieldAlert, Terminal } from "lucide-react";
import { FEATURES_GRID, FeatureCardItem } from "@/data/landingData";
import { RevealOnScroll } from "@/components/RevealOnScroll";

function MiniMockup({ type }: { type: FeatureCardItem["mockupType"] }) {
  switch (type) {
    case "proxy":
      return (
        <div className="rounded-xl bg-[#0F172A] text-sky-200 p-3 font-mono text-[11px] space-y-1">
          <div className="text-slate-400">{"// Đổi Base URL trong 1 dòng"}</div>
          <div>
            baseURL:{" "}
            <span className="text-emerald-400">&quot;/v1/chat/completions&quot;</span>
          </div>
          <div>
            apiKey: <span className="text-sky-400">&quot;wit-live-9a8f...&quot;</span>
          </div>
        </div>
      );
    case "score":
      return (
        <div className="rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-[var(--color-text-heading)]">Phân tích AI</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              Risk 92/100
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-[#365DFF] to-[#FF7A1A]" />
          </div>
        </div>
      );
    case "honeypot":
      return (
        <div className="rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] p-3 space-y-1.5 text-[11px]">
          <div className="flex items-center gap-1.5 font-bold text-amber-700">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Tầng 2 · Đang tung mồi nhử</span>
          </div>
          <div className="font-mono text-[10px] text-[var(--color-text-body)] truncate">
            Link giả: /canary/vip_customers_q4.csv
          </div>
        </div>
      );
    case "canary":
      return (
        <div className="rounded-xl bg-[var(--color-surface-alt)] border border-[var(--color-border)] p-3 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <MapPin className="h-3.5 w-3.5" />
            </span>
            <div>
              <div className="font-bold text-[var(--color-text-heading)] font-mono">
                14.232.118.42
              </div>
              <div className="text-[10px] text-[var(--color-text-muted)]">
                Ho Chi Minh, VN
              </div>
            </div>
          </div>
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
        </div>
      );
    case "ban":
      return (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2 font-bold text-rose-700">
            <Lock className="h-3.5 w-3.5" />
            <span>HTTP 403 · Đã khóa thiết bị</span>
          </div>
          <span className="px-2 py-0.5 rounded-lg bg-white text-[var(--color-primary)] font-bold border border-rose-200">
            Mở khóa
          </span>
        </div>
      );
    case "telegram":
      return (
        <div className="rounded-xl bg-[var(--color-primary-light)] border border-[var(--color-primary)]/20 p-3 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2 font-bold text-[var(--color-primary)]">
            <Bell className="h-3.5 w-3.5" />
            <span>Telegram + Web Realtime</span>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            <Terminal className="h-3 w-3" /> OK
          </span>
        </div>
      );
  }
}

export function FeaturesGridSection() {
  return (
    <section
      id="section-02"
      className="py-14 lg:py-24 bg-[var(--color-surface)] border-b border-[var(--color-border)]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12">
        <RevealOnScroll>
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[11px] font-mono font-bold uppercase tracking-widest">
              02 · PLATFORM CAPABILITIES
            </span>
            <h2 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold tracking-tight text-[var(--color-text-heading)] leading-tight">
              Mọi công cụ{" "}
              <span className="text-[var(--color-primary)]">phòng thủ &amp; truy vết</span>{" "}
              trên một màn hình
            </h2>
            <p className="text-base sm:text-lg text-[var(--color-text-body)] leading-relaxed">
              Thiết kế tối giản cho đội ngũ kỹ thuật và bảo mật: cài đặt nhanh,
              quan sát trực quan và xử lý sự cố trong 1 chạm.
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES_GRID.map((feat, idx) => (
            <RevealOnScroll key={feat.id} delayMs={idx * 60}>
              <article className="h-full rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-5 sm:p-6 shadow-saas hover:-translate-y-1 hover:shadow-saas-lg hover:border-[var(--color-primary)]/40 transition-all duration-300 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <span className="inline-block text-[10px] font-mono font-bold uppercase tracking-widest text-[var(--color-primary)]">
                    {feat.eyebrow}
                  </span>
                  <MiniMockup type={feat.mockupType} />
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold text-[var(--color-text-heading)]">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[var(--color-text-body)] leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              </article>
            </RevealOnScroll>
          ))}
        </div>

        <div className="pt-2">
          <a
            href="#section-03"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded"
          >
            <span>Tiếp theo · 03 Trình diễn &amp; Tình huống thực tế</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

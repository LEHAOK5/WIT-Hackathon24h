"use client";

import { useEffect, useRef, useState } from "react";
import { METRICS_DATA, MetricItem } from "@/data/landingData";
import { RevealOnScroll } from "@/components/RevealOnScroll";

function AnimatedCounter({ item }: { item: MetricItem }) {
  const ref = useRef<HTMLDivElement>(null);
  const [display, setDisplay] = useState<number>(item.value);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplay(item.value);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !started) {
            setStarted(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [item.value, started]);

  useEffect(() => {
    if (!started) return;
    let frameId = 0;
    const duration = 950;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(item.value * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplay(item.value);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [started, item.value]);

  const formatted = item.decimals
    ? display.toFixed(item.decimals)
    : Math.round(display).toString();

  return (
    <div
      ref={ref}
      className="rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6 shadow-saas text-center sm:text-left space-y-2"
    >
      <div className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-[#365DFF] to-[#29B6F6] bg-clip-text text-transparent tabular-nums">
        {item.prefix || ""}
        {formatted}
        {item.suffix}
      </div>
      <div className="text-sm font-bold text-[var(--color-text-heading)]">
        {item.label}
      </div>
      <div className="text-xs text-[var(--color-text-muted)]">
        {item.sublabel}
      </div>
    </div>
  );
}

export function MetricsSection() {
  return (
    <section
      id="section-04"
      className="py-14 lg:py-24 bg-[var(--color-surface)] border-b border-[var(--color-border)]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12">
        <RevealOnScroll>
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] text-[11px] font-mono font-bold uppercase tracking-widest">
              04 · MEASURED IMPACT
            </span>
            <h2 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold tracking-tight text-[var(--color-text-heading)] leading-tight">
              Hiệu quả{" "}
              <span className="text-[var(--color-primary)]">đo lường thực tế</span>{" "}
              trên hệ thống vận hành
            </h2>
            <p className="text-base sm:text-lg text-[var(--color-text-body)] leading-relaxed">
              Tối ưu tốc độ phản hồi cho người dùng thật và khóa chặt rủi ro
              ngay từ lớp cổng API đầu tiên.
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {METRICS_DATA.map((item) => (
            <AnimatedCounter key={item.label} item={item} />
          ))}
        </div>

        <div className="pt-2">
          <a
            href="#section-05"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded"
          >
            <span>Tiếp theo · 05 Khách hàng tin dùng</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

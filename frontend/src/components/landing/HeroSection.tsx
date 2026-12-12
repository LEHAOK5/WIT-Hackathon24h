"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { TechBackground } from "@/components/TechBackground";
import { OrbitalDefenseHub } from "@/components/OrbitalDefenseHub";
import { CUSTOMER_LOGOS, HERO_ROTATING_WORDS } from "@/data/landingData";

const AVATARS = [
  { initials: "MT", bg: "bg-[#365DFF]" },
  { initials: "TV", bg: "bg-[#0EA5E9]" },
  { initials: "HN", bg: "bg-[#10B981]" },
  { initials: "KL", bg: "bg-[#FF7A1A]" },
];

export function HeroSection() {
  const [wordIdx, setWordIdx] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = setInterval(() => {
      setWordIdx((prev) => (prev + 1) % HERO_ROTATING_WORDS.length);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-surface)]">
      <TechBackground variant="hero" />

      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[var(--color-primary-light)] border border-[var(--color-primary)]/20 text-xs font-bold text-[var(--color-primary)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-primary)] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-primary)]" />
              </span>
              <span>AI DEFENSE &amp; ACTIVE HONEYPOT PLATFORM</span>
            </div>

            <h1 className="text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold tracking-tight text-[var(--color-text-heading)] leading-[1.1]">
              Lá chắn AI chủ động chống{" "}
              <span className="inline-block min-w-[230px] sm:min-w-[300px] align-bottom">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={HERO_ROTATING_WORDS[wordIdx]}
                    initial={
                      shouldReduceMotion
                        ? false
                        : { opacity: 0, y: 10 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      shouldReduceMotion ? undefined : { opacity: 0, y: -10 }
                    }
                    transition={{ duration: 0.28 }}
                    className="bg-gradient-to-r from-[#365DFF] via-[#2563EB] to-[#29B6F6] bg-clip-text text-transparent inline-block"
                  >
                    {HERO_ROTATING_WORDS[wordIdx]}
                  </motion.span>
                </AnimatePresence>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[var(--color-text-body)] leading-relaxed max-w-xl">
              Bảo vệ chatbot doanh nghiệp bằng Reverse Proxy, đánh lừa hacker qua
              Honeypot 3 tầng, bắt IP thật với Canary Forensics và khóa thiết bị
              chỉ với 1 dòng <code className="font-mono text-[var(--color-primary)] font-semibold">guard.js</code>.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/playground"
                className="btn-cta-sheen inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold shadow-[0_10px_28px_rgba(54,93,255,0.3)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-primary)]"
              >
                <span>Dùng thử miễn phí ngay</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/portal"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--color-surface)] hover:bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text-heading)] text-sm font-bold shadow-saas transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                <span>Mở Command Center</span>
                <ArrowRight className="h-4 w-4 text-[var(--color-primary)]" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-muted)] font-medium">
              <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Miễn phí khởi tạo
              </span>
              <span>·</span>
              <span>Chỉ 1 phút tích hợp</span>
              <span>·</span>
              <span>Không cần thẻ tín dụng</span>
            </div>

            {/* Social Proof Avatars */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <div className="flex -space-x-2.5">
                {AVATARS.map((av) => (
                  <div
                    key={av.initials}
                    className={`w-9 h-9 rounded-full ${av.bg} text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-[var(--color-surface)] shadow-sm`}
                  >
                    {av.initials}
                  </div>
                ))}
              </div>
              <div className="text-xs">
                <div className="font-bold text-[var(--color-text-heading)] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>1.200+ hệ thống AI &amp; 48.000+ phiên chat được bảo vệ</span>
                </div>
                <div className="text-[var(--color-text-muted)]">
                  Tương thích OpenAI SDK, Gemini, LangChain &amp; mọi website
                </div>
              </div>
            </div>
          </div>

          {/* Right Orbital Diagram */}
          <div className="lg:col-span-5">
            <OrbitalDefenseHub />
          </div>
        </div>

        {/* Customer Logos Marquee */}
        <div className="mt-14 pt-7 border-t border-[var(--color-border)]">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[var(--color-text-muted)] mb-3 text-center sm:text-left">
            Được tin dùng bởi các đội ngũ kỹ thuật &amp; bảo mật AI tại Việt Nam
          </div>
          <div className="marquee-wrapper relative overflow-hidden py-1">
            <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[var(--color-surface)] to-transparent z-10" />
            <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[var(--color-surface)] to-transparent z-10" />
            <div className="animate-marquee items-center gap-5">
              {[...CUSTOMER_LOGOS, ...CUSTOMER_LOGOS].map((logo, idx) => (
                <div
                  key={`${logo}-${idx}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-body)] whitespace-nowrap shrink-0"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
                  <span>{logo}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { ArrowRight, Github, Globe, Mail, Shield } from "lucide-react";

const FOOTER_COLUMNS = [
  {
    title: "Sản phẩm",
    links: [
      { label: "Command Center", href: "/portal" },
      { label: "Phòng Thử Nghiệm", href: "/playground" },
      { label: "Dự án & Khóa API", href: "/projects" },
      { label: "Bản đồ Quét Vị trí", href: "/map" },
    ],
  },
  {
    title: "Công nghệ",
    links: [
      { label: "Reverse Proxy OpenAI", href: "#section-01" },
      { label: "Cognitive AI Engine", href: "#section-01" },
      { label: "Adaptive Honeypot", href: "#section-02" },
      { label: "Canary & guard.js", href: "#section-03" },
    ],
  },
  {
    title: "Tài nguyên",
    links: [
      { label: "Hiệu quả đo lường", href: "#section-04" },
      { label: "Câu chuyện khách hàng", href: "#section-05" },
      { label: "Câu hỏi thường gặp", href: "#section-06" },
      { label: "Super Admin", href: "/admin" },
    ],
  },
  {
    title: "Tài khoản",
    links: [
      { label: "Đăng nhập Portal", href: "/login" },
      { label: "Tạo dự án mới", href: "/projects" },
      { label: "Cấu hình Telegram", href: "/projects" },
      { label: "Quản lý thiết bị khóa", href: "/portal?tab=banned" },
    ],
  },
  {
    title: "Pháp lý",
    links: [
      { label: "Chính sách bảo mật", href: "#section-06" },
      { label: "Điều khoản dịch vụ", href: "#section-06" },
      { label: "Tiêu chuẩn AES-256", href: "#section-01" },
      { label: "Liên hệ hỗ trợ", href: "/login" },
    ],
  },
];

export function FinalCtaAndFooter() {
  return (
    <>
      {/* 11. Final CTA Section */}
      <section className="py-14 lg:py-24 bg-[var(--color-surface-alt)] border-b border-[var(--color-border)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#2A4AD6] via-[#365DFF] to-[#29B6F6] text-white p-8 sm:p-12 shadow-saas-lg text-center space-y-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/15 blur-2xl"
            />
            <div className="relative max-w-2xl mx-auto space-y-3">
              <h2 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold tracking-tight leading-tight">
                Sẵn sàng kích hoạt lá chắn AI chủ động cho doanh nghiệp?
              </h2>
              <p className="text-sm sm:text-base text-white/90">
                Trải nghiệm ngay Phòng Thử Nghiệm hoặc tạo dự án đầu tiên để bảo
                vệ chatbot của bạn trong chưa đầy 1 phút.
              </p>
            </div>

            <div className="relative flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/portal"
                className="btn-cta-sheen inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white text-[#2A4AD6] hover:bg-[#EEF2FF] text-sm font-extrabold shadow-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Bắt đầu miễn phí ngay</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/playground"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Thử Phòng Thử Nghiệm</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="relative text-xs font-semibold text-white/90">
              Miễn phí · Chỉ 1 phút · Không cần thẻ
            </div>
          </div>
        </div>
      </section>

      {/* 12. Footer */}
      <footer className="bg-[var(--color-surface)] pt-14 pb-24 sm:pb-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-8">
            {/* Brand Column (2 cols on lg) */}
            <div className="col-span-2 space-y-4">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#365DFF] to-[#29B6F6] text-white flex items-center justify-center">
                  <Shield className="h-4 w-4" />
                </div>
                <span className="text-base font-extrabold text-[var(--color-text-heading)]">
                  WIT-Gate
                </span>
              </Link>
              <p className="text-xs sm:text-sm text-[var(--color-text-body)] leading-relaxed max-w-xs">
                Nền tảng Bảo vệ AI &amp; Honeypot Chủ động cho doanh nghiệp.
                Phát hiện Prompt Injection theo ngữ cảnh và truy vết Canary
                Forensics.
              </p>
              <div className="flex items-center gap-2.5">
                <a
                  href="#section-01"
                  aria-label="Website WIT-Gate"
                  className="w-9 h-9 rounded-xl border border-[var(--color-border)] text-[var(--color-text-body)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] flex items-center justify-center transition"
                >
                  <Globe className="h-4 w-4" />
                </a>
                <a
                  href="#section-02"
                  aria-label="Mã nguồn SDK WIT-Gate"
                  className="w-9 h-9 rounded-xl border border-[var(--color-border)] text-[var(--color-text-body)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] flex items-center justify-center transition"
                >
                  <Github className="h-4 w-4" />
                </a>
                <a
                  href="mailto:security@witgate.ai"
                  aria-label="Email liên hệ WIT-Gate"
                  className="w-9 h-9 rounded-xl border border-[var(--color-border)] text-[var(--color-text-body)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] flex items-center justify-center transition"
                >
                  <Mail className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* 5 Link Columns */}
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--color-text-heading)]">
                  {col.title}
                </div>
                <ul className="space-y-2 text-xs text-[var(--color-text-body)]">
                  {col.links.map((lk) => (
                    <li key={lk.label}>
                      <Link
                        href={lk.href}
                        className="hover:text-[var(--color-primary)] transition"
                      >
                        {lk.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-[var(--color-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--color-text-muted)]">
            <div>
              © 2026 WIT-Gate Security Platform. Liên hệ: security@witgate.ai
            </div>
            <div className="flex items-center gap-4">
              <a href="#section-06" className="hover:text-[var(--color-primary)]">
                Chính sách bảo mật
              </a>
              <a href="#section-06" className="hover:text-[var(--color-primary)]">
                Điều khoản sử dụng
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

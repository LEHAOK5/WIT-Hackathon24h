"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, Menu, Moon, Shield, Sun, X } from "lucide-react";

const NAV_LINKS = [
  { label: "Giải pháp", href: "#section-03" },
  { label: "Kiến trúc AI", href: "#section-01" },
  { label: "Tính năng", href: "#section-02" },
  { label: "Hiệu quả", href: "#section-04" },
  { label: "Phòng Thử Nghiệm", href: "/playground" },
];

export function LandingHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const saved =
      typeof window !== "undefined"
        ? window.localStorage.getItem("witgate_theme")
        : null;
    if (saved === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      setDarkMode(true);
    }
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.setAttribute("data-theme", "dark");
      window.localStorage.setItem("witgate_theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
      window.localStorage.setItem("witgate_theme", "light");
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[var(--color-surface)]/92 backdrop-blur-md border-b border-[var(--color-border)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded-xl"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1565C0] to-[#29B6F6] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight text-[var(--color-text-heading)] block leading-none">
              WIT-Gate
            </span>
            <span className="text-[10px] font-semibold text-[var(--color-text-muted)] tracking-wider">
              WEBSITE · AI · BẢO MẬT SỐ
            </span>
          </div>
        </Link>

        {/* Clean Centered Nav (webcongnghe.net style) */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-body)]"
        >
          {NAV_LINKS.map((item, idx) => (
            <div key={item.label} className="flex items-center gap-1.5">
              {idx > 0 && <span className="text-[var(--color-border)]">·</span>}
              <Link
                href={item.href}
                className="px-3 py-1.5 rounded-lg hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                {item.label}
              </Link>
            </div>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={darkMode ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"}
            className="w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-body)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] flex items-center justify-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-alt)] text-[var(--color-text-body)] hover:text-[var(--color-text-heading)] text-xs font-semibold transition"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Super Admin</span>
          </Link>

          <Link
            href="/portal"
            className="btn-cta-sheen hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold shadow-[0_6px_18px_rgba(54,93,255,0.28)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-primary)]"
          >
            <span>Vào Command Center</span>
            <span aria-hidden="true">→</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileOpen}
            className="lg:hidden w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-heading)] flex items-center justify-center"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[var(--color-text-heading)] hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)]"
            >
              {item.label}
            </Link>
          ))}
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="py-2.5 rounded-xl border border-[var(--color-border)] text-center text-xs font-bold text-[var(--color-text-heading)]"
            >
              Đăng nhập
            </Link>
            <Link
              href="/portal"
              onClick={() => setMobileOpen(false)}
              className="py-2.5 rounded-xl bg-[var(--color-primary)] text-white text-center text-xs font-bold"
            >
              Command Center →
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

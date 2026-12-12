"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BrainCircuit,
  ChevronDown,
  FlaskConical,
  KeyRound,
  Lock,
  MapPin,
  Menu,
  Moon,
  Radar,
  Shield,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import { MEGA_MENUS, MegaMenuItem } from "@/data/landingData";

function renderMenuIcon(name: MegaMenuItem["iconName"]) {
  switch (name) {
    case "brain":
      return <BrainCircuit className="h-4 w-4" />;
    case "radar":
      return <Radar className="h-4 w-4" />;
    case "lock":
      return <Lock className="h-4 w-4" />;
    case "terminal":
      return <Terminal className="h-4 w-4" />;
    case "flask":
      return <FlaskConical className="h-4 w-4" />;
    case "map":
      return <MapPin className="h-4 w-4" />;
    case "key":
      return <KeyRound className="h-4 w-4" />;
    default:
      return <Shield className="h-4 w-4" />;
  }
}

export function LandingHeader() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(
    "solutions"
  );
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
    <header
      className="sticky top-0 z-40 bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-border)]"
      onMouseLeave={() => setOpenMenu(null)}
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded-xl"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#365DFF] to-[#29B6F6] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight text-[var(--color-text-heading)] block leading-none">
              WIT-Gate
            </span>
            <span className="text-[10px] font-semibold text-[var(--color-text-muted)] tracking-wider">
              AI DEFENSE SAAS
            </span>
          </div>
        </Link>

        {/* Desktop Mega-Menu */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-1"
        >
          {MEGA_MENUS.map((group) => {
            const isOpen = openMenu === group.id;
            return (
              <div
                key={group.id}
                className="relative"
                onMouseEnter={() => setOpenMenu(group.id)}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenMenu(isOpen ? null : group.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-[var(--color-text-body)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      isOpen ? "rotate-180 text-[var(--color-primary)]" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full pt-2 w-[480px] z-50">
                    <div className="rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-saas p-3 grid grid-cols-2 gap-2">
                      {group.items.map((item) => (
                        <Link
                          key={item.title}
                          href={item.href}
                          onClick={() => setOpenMenu(null)}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-[var(--color-primary-light)] transition group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                        >
                          <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0 group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors">
                            {renderMenuIcon(item.iconName)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[var(--color-text-heading)] group-hover:text-[var(--color-primary)]">
                              {item.title}
                            </div>
                            <p className="text-[11px] text-[var(--color-text-body)] mt-0.5 line-clamp-2 leading-snug">
                              {item.description}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <a
            href="#section-04"
            className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[var(--color-text-body)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            Hiệu quả
          </a>
          <Link
            href="/playground"
            className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[var(--color-text-body)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            Phòng Thử Nghiệm
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={darkMode ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"}
            className="w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-body)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] flex items-center justify-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/login"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-alt)] text-[var(--color-text-heading)] text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            Đăng nhập
          </Link>

          <Link
            href="/portal"
            className="btn-cta-sheen hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold shadow-[0_6px_18px_rgba(54,93,255,0.28)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-primary)]"
          >
            <span>Đăng ký</span>
            <span aria-hidden="true">→</span>
          </Link>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileOpen}
            className="lg:hidden w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-heading)] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Accordion Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-4 space-y-3">
          {MEGA_MENUS.map((group) => {
            const expanded = mobileAccordion === group.id;
            return (
              <div
                key={group.id}
                className="rounded-2xl border border-[var(--color-border)] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() =>
                    setMobileAccordion(expanded ? null : group.id)
                  }
                  className="w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-[var(--color-text-heading)] bg-[var(--color-surface-alt)]"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      expanded ? "rotate-180 text-[var(--color-primary)]" : ""
                    }`}
                  />
                </button>
                {expanded && (
                  <div className="p-2 space-y-1 bg-[var(--color-surface)]">
                    {group.items.map((item) => (
                      <Link
                        key={item.title}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[var(--color-primary-light)]"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                          {renderMenuIcon(item.iconName)}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[var(--color-text-heading)]">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[var(--color-text-body)]">
                            {item.description}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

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
              Đăng ký miễn phí
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

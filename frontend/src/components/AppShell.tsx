"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  KeyRound,
  Radar,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { NotificationCenter } from "@/components/NotificationCenter";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Command Center",
    icon: Radar,
    description: "Live Threat & Canary Forensics",
  },
  {
    href: "/projects",
    label: "Projects & Keys",
    icon: KeyRound,
    description: "Upstreams & SDK Snippets",
  },
  {
    href: "/playground",
    label: "Live Playground",
    icon: Terminal,
    description: "Split-Screen Attack Simulator",
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar (Desktop) */}
      <aside className="w-full lg:w-64 lg:min-h-screen bg-navy-900/90 border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between lg:justify-start gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.18)]">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white flex items-center gap-2">
                WIT-Gate
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 border border-emerald-500/30">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400">AI Defense & Honeypot</p>
            </div>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Active
            </div>
            <NotificationCenter />
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all shrink-0 ${
                  isActive
                    ? "bg-slate-800/90 border-emerald-500/40 text-white shadow-[0_0_18px_rgba(16,185,129,0.08)]"
                    : "bg-transparent border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-800/40"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? "text-emerald-400"
                      : "text-slate-500 group-hover:text-slate-300"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-tight">
                    {item.label}
                  </div>
                  <div className="hidden lg:block text-[11px] text-slate-500 truncate mt-0.5">
                    {item.description}
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto p-4 border-t border-slate-800/80">
          <div className="rounded-xl bg-navy-950/90 border border-slate-800 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-emerald-400" />
                Defense Engine
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                ONLINE
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
              2-Tier Regex + Gemini 2.5 Flash • Redis 24h Sticky Trap
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar (Desktop) */}
        <header className="hidden lg:flex items-center justify-between px-8 py-3.5 bg-navy-900/50 border-b border-slate-800/80 backdrop-blur-sm">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 font-mono">
              /v1/chat/completions
            </span>
            <span>OpenAI SDK Compatible Reverse Proxy</span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              SAFE
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              TRAPPED
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/15 text-red-400 border border-red-500/40 animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              CANARY TRIGGERED
            </span>
            <div className="pl-2 border-l border-slate-800">
              <NotificationCenter />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

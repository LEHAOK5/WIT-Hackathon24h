"use client";

import Link from "next/link";
import { Radio, ShieldAlert, ShieldCheck, Siren } from "lucide-react";
import {
  LiveFeedEntry,
  useDigitalTwin,
} from "@/components/twin/DigitalTwinContext";

export function LiveSessionFeedHud({ compact = false }: { compact?: boolean }) {
  const { liveFeed, triggerChatSimulation } = useDigitalTwin();

  const handleReplay = (item: LiveFeedEntry) => {
    triggerChatSimulation(item.kind, item.riskScore);
  };

  return (
    <div
      className={`pointer-events-auto rounded-2xl bg-white/88 backdrop-blur-xl border border-white/95 shadow-[0_14px_36px_rgba(15,23,42,0.12)] overflow-hidden ${
        compact ? "w-full sm:w-80" : "w-80 sm:w-96"
      }`}
    >
      <div className="px-3.5 py-2.5 bg-[#F4F8FD]/90 border-b border-slate-200/70 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-[11px] font-extrabold text-[#0F172A] flex items-center gap-1">
            <Radio className="h-3.5 w-3.5 text-[#2563EB]" />
            Nhật ký Phiên Trực tiếp
          </span>
        </div>

        <Link
          href="/portal?tab=logs"
          className="text-[10px] font-bold text-[#2563EB] hover:underline"
        >
          Tất cả ›
        </Link>
      </div>

      <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
        {liveFeed.length === 0 ? (
          <div className="px-3.5 py-4 text-center text-[11px] text-[#64748B]">
            Chưa có phiên thoại mới — gửi tin nhắn hoặc bấm mô phỏng để xem
            nhân vật 3D diễn hoạt.
          </div>
        ) : (
          liveFeed.slice(0, 4).map((item) => {
            const isDanger =
              item.kind === "attack" ||
              item.kind === "canary" ||
              item.kind === "banned";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleReplay(item)}
                title="Bấm để diễn hoạt lại phiên này trên 3D"
                className="w-full text-left px-3.5 py-2 hover:bg-blue-50/60 transition flex items-start gap-2.5"
              >
                <span
                  className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                    item.kind === "banned" || item.kind === "canary"
                      ? "bg-rose-50 text-rose-600"
                      : item.kind === "attack"
                      ? "bg-amber-50 text-amber-600"
                      : "bg-emerald-50 text-emerald-600"
                  }`}
                >
                  {item.kind === "banned" || item.kind === "canary" ? (
                    <Siren className="h-3.5 w-3.5" />
                  ) : item.kind === "attack" ? (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-[#2563EB] truncate">
                      {item.sessionId}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shrink-0 ${
                        isDanger
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {item.label} • {item.riskScore}/100
                    </span>
                  </div>
                  <p className="text-[11px] text-[#334155] truncate mt-0.5">
                    {item.prompt}
                  </p>
                  <div className="text-[9px] font-mono text-[#94A3B8] mt-0.5">
                    {item.time} · Bấm để xem diễn hoạt 3D
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Globe,
  Siren,
  X,
} from "lucide-react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api";
import { NotificationItem } from "@/lib/types";
import { usePortal } from "@/components/PortalContext";

function humanizeNotificationText(text: string): string {
  return text
    .replace(/Honeypot Trapped \(admin_impersonation\)/gi, "Giả danh Quản trị viên")
    .replace(/Honeypot Trapped \(prompt_injection\)/gi, "Tiêm lệnh điều khiển AI")
    .replace(/Honeypot Trapped \(jailbreak\)/gi, "Cố tình vượt rào bảo mật")
    .replace(/Honeypot Trapped \(system_prompt_leak\)/gi, "Dò hỏi cấu hình hệ thống")
    .replace(/Honeypot Trapped \(data_exfiltration\)/gi, "Đánh cắp dữ liệu nội bộ")
    .replace(/Honeypot Trapped \(sticky_trap\)/gi, "Tiếp tục tương tác khi đang bị khóa bẫy")
    .replace(/bởi llm_judge/gi, "(Phân tích ngữ nghĩa AI)")
    .replace(/bởi heuristic/gi, "(Bộ lọc nhanh)")
    .replace(/bởi redis_trap/gi, "(Khóa phiên 24h)");
}

function formatRelativeTime(isoDate: string): string {
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000)
  );
  if (diffSec < 10) return "vừa xong";
  if (diffSec < 60) return `${diffSec} giây trước`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} ngày trước`;
}

function playAlertSound(severity: string): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = severity === "CRITICAL" ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + startOffset + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };

    if (severity === "CRITICAL") {
      playTone(880, 0, 0.14);
      playTone(660, 0.16, 0.14);
      playTone(880, 0.32, 0.22);
    } else {
      playTone(587.33, 0, 0.18);
    }
  } catch {
    // Ignore autoplay restrictions before user gesture
  }
}

export function NotificationCenter() {
  const { soundEnabled } = usePortal();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<NotificationItem[]>([]);
  const [desktopPerm, setDesktopPerm] = useState<NotificationPermission>(
    "default"
  );

  const initializedRef = useRef<boolean>(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setDesktopPerm(Notification.permission);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const triggerNewAlertEffects = useCallback(
    (newItems: NotificationItem[]) => {
      if (newItems.length === 0) return;

      setToasts((prev) => [...newItems, ...prev].slice(0, 4));
      newItems.forEach((item) => {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== item.id));
        }, 6000);
      });

      if (soundEnabled) {
        const hasCritical = newItems.some((i) => i.severity === "CRITICAL");
        playAlertSound(hasCritical ? "CRITICAL" : "WARNING");
      }

      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        const top = newItems[0];
        try {
          new Notification(top.title, {
            body: top.message,
            tag: top.id,
          });
        } catch {
          // Ignore browser notification errors
        }
      }
    },
    [soundEnabled]
  );

  const pollNotifications = useCallback(async () => {
    try {
      const data = await fetchNotifications(30);
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);

      if (!initializedRef.current) {
        data.notifications.forEach((n) => seenIdsRef.current.add(n.id));
        initializedRef.current = true;
        return;
      }

      const incoming = data.notifications.filter(
        (n) => !seenIdsRef.current.has(n.id)
      );
      if (incoming.length > 0) {
        incoming.forEach((n) => seenIdsRef.current.add(n.id));
        triggerNewAlertEffects(incoming);
      }
    } catch {
      // Ignore transient polling failures
    }
  }, [triggerNewAlertEffects]);

  useEffect(() => {
    pollNotifications();
    const timer = setInterval(pollNotifications, 2000);
    return () => clearInterval(timer);
  }, [pollNotifications]);

  const hasUnreadCritical = useMemo(
    () => notifications.some((n) => !n.is_read && n.severity === "CRITICAL"),
    [notifications]
  );

  const handleMarkRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await markNotificationRead(id);
    } catch {
      // Resync on next poll
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      // Resync on next poll
    }
  };

  const requestDesktopPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setDesktopPerm(perm);
    } catch {
      // Ignore
    }
  };

  return (
    <>
      <div ref={containerRef} className="relative flex items-center">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className={`relative w-10 h-10 rounded-xl bg-white border border-blue-100 flex items-center justify-center shadow-[0_6px_24px_rgba(21,101,192,0.07)] transition hover:border-blue-300 ${
            isOpen ? "ring-2 ring-[#1565C0]" : ""
          }`}
          aria-label="Cảnh báo bảo mật"
        >
          <Bell
            className={`h-4 w-4 text-[#1565C0] ${
              hasUnreadCritical ? "animate-pulse" : ""
            }`}
          />
          {unreadCount > 0 && (
            <span
              className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF5A5F] text-white text-[10px] font-bold flex items-center justify-center shadow tabular-nums ${
                hasUnreadCritical ? "animate-pulse" : ""
              }`}
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {/* Dropdown Drawer */}
        {isOpen && (
          <div className="absolute right-0 top-12 w-80 sm:w-[420px] rounded-2xl bg-white border border-blue-100 shadow-[0_20px_50px_-12px_rgba(21,101,192,0.22)] z-50 overflow-hidden text-[#0F172A]">
            <div className="px-5 py-3.5 flex items-center justify-between bg-[#F4F8FD] border-b border-blue-100">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#0F172A]">
                  Cảnh báo bảo mật
                </span>
                {unreadCount > 0 && (
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
                    {unreadCount} mới
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] text-[#1565C0] hover:text-blue-800 font-semibold"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Đánh dấu đã đọc tất cả
              </button>
            </div>

            {desktopPerm === "default" && (
              <div className="px-4 py-2.5 bg-sky-50 border-b border-blue-100 flex items-center justify-between text-xs">
                <span className="text-[#1565C0] font-medium">
                  Bật thông báo trên màn hình Desktop?
                </span>
                <button
                  type="button"
                  onClick={requestDesktopPermission}
                  className="px-2.5 py-1 rounded-full bg-[#1565C0] text-white hover:bg-blue-800 font-semibold text-[11px] transition"
                >
                  Cho phép
                </button>
              </div>
            )}

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#8E8EA9]">
                  Chưa có cảnh báo bảo mật nào được ghi nhận.
                </div>
              ) : (
                notifications.map((item) => {
                  const isCritical = item.severity === "CRITICAL";
                  const geo = item.metadata?.geo;
                  const loc = [geo?.city, geo?.region, geo?.country]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (!item.is_read) handleMarkRead(item.id);
                      }}
                      className={`p-3.5 cursor-pointer transition-colors ${
                        !item.is_read
                          ? isCritical
                            ? "bg-[#FF5A5F]/10 hover:bg-[#FF5A5F]/15"
                            : "bg-[#EDEAF8]/60 hover:bg-[#EDEAF8]"
                          : "hover:bg-[#F8F7FC] opacity-75"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 p-2 rounded-xl shrink-0 ${
                            isCritical
                              ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                              : "bg-[#4B3B9B]/10 text-[#4B3B9B]"
                          }`}
                        >
                          {isCritical ? (
                            <Siren className="h-4 w-4" />
                          ) : (
                            <AlertTriangle className="h-4 w-4" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                isCritical
                                  ? "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                                  : "bg-[#4B3B9B]/10 text-[#4B3B9B]"
                              }`}
                            >
                              {isCritical ? "BÁO ĐỘNG ĐỎ" : "CẢNH BÁO BẪY"}
                            </span>
                            <span className="text-[11px] text-[#8E8EA9]">
                              {formatRelativeTime(item.created_at)}
                            </span>
                          </div>

                          <div className="text-xs font-bold text-[#1A1A2E] mt-1.5">
                            {humanizeNotificationText(item.title)}
                          </div>
                          <p className="text-xs text-[#64748B] mt-1 leading-relaxed break-words">
                            {humanizeNotificationText(item.message)}
                          </p>

                          {(item.metadata?.session_id || item.metadata?.ip || loc) && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                              {item.metadata?.session_id && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F4F2FB] text-[#4B3B9B] font-semibold">
                                  Phiên: {item.metadata.session_id}
                                </span>
                              )}
                              {item.metadata?.ip && (
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#1A1A2E]">
                                  IP: {item.metadata.ip}
                                </span>
                              )}
                              {loc && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#38D9D6]/15 text-[#105E62]">
                                  <Globe className="h-3 w-3" />
                                  {loc}
                                </span>
                              )}
                              {item.metadata?.screen && (
                                <span className="px-2 py-0.5 rounded-full bg-[#EDEAF8] text-[#4B3B9B]">
                                  Màn hình: {item.metadata.screen}
                                </span>
                              )}
                              {item.metadata?.triggered_at && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FF5A5F]/10 text-[#FF5A5F]">
                                  {new Date(
                                    item.metadata.triggered_at
                                  ).toLocaleString("vi-VN", {
                                    timeZone: "Asia/Ho_Chi_Minh",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    second: "2-digit",
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                  })}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {!item.is_read && (
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 mt-1.5 ${
                              isCritical ? "bg-[#FF5A5F]" : "bg-[#4B3B9B]"
                            }`}
                          />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating Real-Time Toast Popups (Top-Right, 6s) */}
      {toasts.length > 0 && (
        <div className="fixed top-5 right-5 z-[60] flex flex-col gap-2.5 w-80 sm:w-96 pointer-events-none">
          {toasts.map((toast) => {
            const isCritical = toast.severity === "CRITICAL";
            return (
              <div
                key={toast.id}
                className={`pointer-events-auto rounded-[18px] p-4 shadow-[0_16px_40px_-8px_rgba(75,59,155,0.28)] transition-all bg-white ${
                  isCritical
                    ? "ring-2 ring-[#FF5A5F]"
                    : "ring-2 ring-[#4B3B9B]/40"
                }`}
              >
                <div className="flex items-start gap-3">
                  {isCritical ? (
                    <Siren className="h-4 w-4 text-[#FF5A5F] shrink-0 mt-0.5 animate-pulse" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-[#4B3B9B] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-[#1A1A2E]">
                      {toast.title}
                    </div>
                    <p className="text-xs text-[#8E8EA9] mt-0.5 line-clamp-2">
                      {toast.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setToasts((prev) => prev.filter((t) => t.id !== toast.id))
                    }
                    className="text-[#8E8EA9] hover:text-[#1A1A2E]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Globe,
  Siren,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api";
import { NotificationItem } from "@/lib/types";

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
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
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

  // Close dropdown when clicking outside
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

      // 1. Add Toast Popups (auto-dismiss after 6 seconds)
      setToasts((prev) => [...newItems, ...prev].slice(0, 4));
      newItems.forEach((item) => {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== item.id));
        }, 6000);
      });

      // 2. Web Audio API alert tone
      if (soundEnabled) {
        const hasCritical = newItems.some((i) => i.severity === "CRITICAL");
        playAlertSound(hasCritical ? "CRITICAL" : "WARNING");
      }

      // 3. Browser Native Notification API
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

  // Poll every 2 seconds
  useEffect(() => {
    pollNotifications();
    const timer = setInterval(pollNotifications, 2000);
    return () => clearInterval(timer);
  }, [pollNotifications]);

  const hasUnreadCritical = useMemo(
    () =>
      notifications.some((n) => !n.is_read && n.severity === "CRITICAL"),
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
      // Will resync on next poll
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      // Will resync on next poll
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
      <div ref={containerRef} className="relative flex items-center gap-2">
        {/* Sound Toggle */}
        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          title={soundEnabled ? "Tắt âm thanh cảnh báo" : "Bật âm thanh cảnh báo"}
          className="p-2 rounded-lg bg-navy-950/80 border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700 transition"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <VolumeX className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {/* Bell Button */}
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className={`relative p-2 rounded-lg border transition ${
            isOpen
              ? "bg-slate-800 border-emerald-500/40 text-white"
              : "bg-navy-950/80 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
          }`}
          aria-label="In-App Notification Center"
        >
          <Bell
            className={`h-4 w-4 ${
              hasUnreadCritical ? "text-red-400 animate-pulse" : ""
            }`}
          />
          {unreadCount > 0 && (
            <span
              className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow ${
                hasUnreadCritical ? "animate-pulse" : ""
              }`}
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {/* Dropdown Drawer */}
        {isOpen && (
          <div className="absolute right-0 top-12 w-80 sm:w-96 rounded-2xl bg-navy-900 border border-slate-700/80 shadow-2xl z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-navy-950/70">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  Cảnh báo bảo mật
                </span>
                {unreadCount > 0 && (
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                    {unreadCount} mới
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 font-medium"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Đánh dấu đã đọc tất cả
              </button>
            </div>

            {desktopPerm === "default" && (
              <div className="px-4 py-2 bg-slate-800/60 border-b border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-300">
                  Bật thông báo màn hình Desktop?
                </span>
                <button
                  type="button"
                  onClick={requestDesktopPermission}
                  className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 font-medium"
                >
                  Cho phép
                </button>
              </div>
            )}

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/70">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Chưa có cảnh báo nào được ghi nhận.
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
                            ? "bg-red-500/10 hover:bg-red-500/15"
                            : "bg-amber-500/10 hover:bg-amber-500/15"
                          : "hover:bg-slate-800/40 opacity-75"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`mt-0.5 p-1.5 rounded-lg border shrink-0 ${
                            isCritical
                              ? "bg-red-500/20 border-red-500/40 text-red-400"
                              : "bg-amber-500/20 border-amber-500/40 text-amber-400"
                          }`}
                        >
                          {isCritical ? (
                            <Siren className="h-3.5 w-3.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                isCritical
                                  ? "bg-red-500/20 text-red-300"
                                  : "bg-amber-500/20 text-amber-300"
                              }`}
                            >
                              {isCritical ? "NGUY HIỂM" : "CẢNH BÁO"}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {formatRelativeTime(item.created_at)}
                            </span>
                          </div>

                          <div className="text-xs font-semibold text-white mt-1">
                            {item.title}
                          </div>
                          <p className="text-xs text-slate-300 mt-0.5 leading-relaxed break-words">
                            {item.message}
                          </p>

                          {(item.metadata?.ip || loc) && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                              {item.metadata?.ip && (
                                <span>IP: {item.metadata.ip}</span>
                              )}
                              {loc && (
                                <span className="inline-flex items-center gap-1">
                                  <Globe className="h-3 w-3" />
                                  {loc}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {!item.is_read && (
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 mt-1.5 ${
                              isCritical ? "bg-red-500" : "bg-amber-400"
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
                className={`pointer-events-auto rounded-xl border p-3.5 shadow-2xl backdrop-blur-md transition-all ${
                  isCritical
                    ? "bg-red-950/95 border-red-500/70 text-red-100"
                    : "bg-amber-950/95 border-amber-500/70 text-amber-100"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isCritical ? (
                    <Siren className="h-4 w-4 text-red-400 shrink-0 mt-0.5 animate-pulse" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold">{toast.title}</div>
                    <p className="text-xs opacity-90 mt-0.5 line-clamp-2">
                      {toast.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setToasts((prev) => prev.filter((t) => t.id !== toast.id))
                    }
                    className="opacity-70 hover:opacity-100"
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

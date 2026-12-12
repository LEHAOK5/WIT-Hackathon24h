"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  FolderKanban,
  Lock,
  LogOut,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Users,
} from "lucide-react";
import {
  AdminLockError,
  fetchSuperAdminOverview,
  getAdminLockStatus,
  getOrCreateDeviceId,
  superAdminLogin,
  superAdminUpdateProject,
  superAdminUpdateUser,
} from "@/lib/api";
import { PlatformUser, Project, SuperAdminOverviewResponse } from "@/lib/types";

const STORAGE_ADMIN_TOKEN = "witgate_super_admin_token";

function formatCountdown(secs: number): string {
  const m = Math.floor(secs / 60)
    .toString()
    .padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function SuperAdminPage() {
  const [deviceId, setDeviceId] = useState("");
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState<number>(0);

  const [overview, setOverview] = useState<SuperAdminOverviewResponse | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savingProjectId, setSavingProjectId] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [projectDrafts, setProjectDrafts] = useState<
    Record<
      string,
      {
        honeypot_persona: string;
        telegram_chat_id: string;
        is_active: boolean;
        honeypot_enabled: boolean;
        canary_enabled: boolean;
      }
    >
  >({});

  useEffect(() => {
    const devId = getOrCreateDeviceId();
    setDeviceId(devId);
    const saved =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem(STORAGE_ADMIN_TOKEN)
        : null;
    if (saved) {
      setAdminToken(saved);
    } else {
      getAdminLockStatus(devId)
        .then((res) => {
          if (res.locked && res.retry_after_seconds > 0) {
            setLockSeconds(res.retry_after_seconds);
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSeconds]);

  const loadOverview = useCallback(async (token: string) => {
    setLoadingData(true);
    try {
      const data = await fetchSuperAdminOverview(token);
      setOverview(data);
      const drafts: Record<
        string,
        {
          honeypot_persona: string;
          telegram_chat_id: string;
          is_active: boolean;
          honeypot_enabled: boolean;
          canary_enabled: boolean;
        }
      > = {};
      for (const p of data.projects) {
        drafts[p.id] = {
          honeypot_persona: p.honeypot_persona || "",
          telegram_chat_id: p.telegram_chat_id || "",
          is_active: Boolean(p.is_active),
          honeypot_enabled: Boolean(p.honeypot_enabled),
          canary_enabled: Boolean(p.canary_enabled),
        };
      }
      setProjectDrafts(drafts);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Phiên Admin hết hạn";
      if (msg.includes("401") || msg.toLowerCase().includes("admin")) {
        setAdminToken(null);
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(STORAGE_ADMIN_TOKEN);
        }
      }
      setLoginError(msg);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      loadOverview(adminToken);
    }
  }, [adminToken, loadOverview]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim() || lockSeconds > 0) return;
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await superAdminLogin(password, deviceId);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(STORAGE_ADMIN_TOKEN, res.token);
      }
      setAdminToken(res.token);
      setPassword("");
    } catch (err) {
      if (err instanceof AdminLockError) {
        setLockSeconds(err.retryAfterSeconds);
        setLoginError(err.message);
      } else {
        setLoginError(
          err instanceof Error ? err.message : "Đăng nhập Admin thất bại."
        );
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(STORAGE_ADMIN_TOKEN);
    }
    setAdminToken(null);
    setOverview(null);
  };

  const handleSaveProject = async (project: Project) => {
    if (!adminToken) return;
    const draft = projectDrafts[project.id];
    if (!draft) return;
    setSavingProjectId(project.id);
    setFeedback(null);
    try {
      await superAdminUpdateProject(adminToken, project.id, {
        honeypot_persona: draft.honeypot_persona,
        telegram_chat_id: draft.telegram_chat_id,
        is_active: draft.is_active,
        honeypot_enabled: draft.honeypot_enabled,
        canary_enabled: draft.canary_enabled,
      });
      setFeedback(`Đã lưu cấu hình dự án "${project.name}" thành công!`);
      await loadOverview(adminToken);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Cập nhật dự án thất bại."
      );
    } finally {
      setSavingProjectId(null);
    }
  };

  const handleToggleUserSuspend = async (user: PlatformUser) => {
    if (!adminToken) return;
    setUpdatingUserId(user.id);
    setFeedback(null);
    try {
      await superAdminUpdateUser(adminToken, user.id, {
        is_suspended: !user.is_suspended,
      });
      setFeedback(
        !user.is_suspended
          ? `Đã tạm khóa user ${user.email}.`
          : `Đã mở khóa user ${user.email}.`
      );
      await loadOverview(adminToken);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Cập nhật user thất bại."
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  if (!adminToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0B3B8C] via-[#154BB0] to-[#1E5CC7] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D63D8] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Về Portal
            </Link>
            <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D63D8] text-[10px] font-bold uppercase tracking-wider">
              DEVELOPER ONLY
            </span>
          </div>

          <div className="flex flex-col items-center text-center space-y-2.5">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${
                lockSeconds > 0
                  ? "bg-[#FF5A5F] text-white animate-pulse"
                  : "bg-[#1D63D8] text-white"
              }`}
            >
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-extrabold text-[#0F172A]">
              Quản trị Nền tảng (Super Admin)
            </h1>
            <p className="text-xs text-[#64748B]">
              Nhập mật khẩu lập trình viên cấp cao để điều phối toàn bộ User &amp; Dự án. Sai quá 5 lần sẽ khóa thiết bị 5 phút.
            </p>
          </div>

          {lockSeconds > 0 ? (
            <div className="rounded-2xl bg-[#FF5A5F]/10 border border-[#FF5A5F]/30 p-5 text-center space-y-2">
              <div className="text-xs font-bold uppercase text-[#B91C1C]">
                Thiết bị tạm thời bị khóa
              </div>
              <div className="text-3xl font-mono font-extrabold text-[#FF5A5F] tabular-nums">
                {formatCountdown(lockSeconds)}
              </div>
              <p className="text-xs text-[#7F1D1D]">
                Bạn đã nhập sai mật khẩu 5 lần liên tiếp. Vui lòng đợi hết 5 phút để đăng nhập lại.
              </p>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              {loginError && (
                <div className="rounded-xl bg-[#FF5A5F]/10 border border-[#FF5A5F]/20 px-4 py-3 text-xs font-semibold text-[#FF5A5F]">
                  {loginError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F172A]">
                  Mật khẩu Super Admin
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu lập trình viên..."
                    className="w-full bg-[#F4F8FD] border border-slate-200 rounded-xl pl-4 pr-11 py-3 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1D63D8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] p-1"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loggingIn || !password.trim()}
                className="w-full py-3.5 px-5 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white font-semibold text-sm shadow-lg transition disabled:opacity-50"
              >
                {loggingIn ? "Đang xác thực..." : "Đăng nhập Super Admin"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F8FD] p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="rounded-[24px] bg-white px-6 py-4 shadow-[0_14px_30px_-10px_rgba(21,101,192,0.16)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1565C0] to-[#0F172A] text-white flex items-center justify-center shadow-md">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#0F172A]">
                WIT-Gate Super Admin — Điều phối Toàn Nền Tảng
              </h1>
              <p className="text-xs text-[#64748B]">
                Xem toàn bộ User Google, giám sát lưu lượng và tùy chỉnh mọi tính năng dự án của người dùng
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => adminToken && loadOverview(adminToken)}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4F8FD] hover:bg-[#EFF6FF] text-xs font-semibold text-[#1565C0] transition"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
              />
              Làm mới
            </button>
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-xs font-semibold text-white transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Về Portal
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF5A5F]/15 hover:bg-[#FF5A5F] text-[#FF5A5F] hover:text-white text-xs font-semibold transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </div>
        </div>

        {feedback && (
          <div className="rounded-2xl bg-[#2ECC71]/15 border border-[#2ECC71]/30 px-4 py-3 text-xs font-semibold text-[#15803D] flex items-center gap-2">
            <Check className="h-4 w-4" />
            {feedback}
          </div>
        )}

        {/* Global Stats */}
        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {[
              { label: "Tổng User Google", val: overview.stats.total_users, color: "text-[#1565C0]" },
              { label: "Tổng Dự án", val: overview.stats.total_projects, color: "text-[#0F172A]" },
              { label: "Tổng Request", val: overview.stats.total_requests, color: "text-[#0F766E]" },
              { label: "Tấn công bị chặn", val: overview.stats.total_attacks, color: "text-[#B45309]" },
              { label: "Thiết bị bị khóa", val: overview.stats.total_banned_devices, color: "text-[#FF5A5F]" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[20px] bg-white p-4 shadow-[0_12px_28px_-10px_rgba(21,101,192,0.14)]"
              >
                <div className="text-[11px] font-semibold text-[#64748B]">
                  {item.label}
                </div>
                <div className={`text-2xl font-extrabold tabular-nums mt-1 ${item.color}`}>
                  {item.val}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Users Table */}
        <div className="rounded-[24px] bg-white p-6 shadow-[0_16px_34px_-10px_rgba(21,101,192,0.16)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[#1565C0]" />
              <h2 className="text-base font-bold text-[#0F172A]">
                Tài khoản Người dùng (Google Users)
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#64748B]">
              {overview?.users.length || 0} tài khoản
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8FD] border-b border-[#EFF6FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3 px-4">Người dùng</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Số dự án</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F8FD] text-xs">
                {!overview || overview.users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#64748B]">
                      Chưa có tài khoản Google nào đăng nhập vào nền tảng.
                    </td>
                  </tr>
                ) : (
                  overview.users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F4F8FD]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {u.avatar_url ? (
                            <img
                              src={u.avatar_url}
                              alt={u.full_name || u.email}
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#EFF6FF] text-[#1565C0] font-bold flex items-center justify-center">
                              {(u.full_name || u.email).slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="font-bold text-[#0F172A]">
                            {u.full_name || "Chưa đặt tên"}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#1565C0]">
                        {u.email}
                      </td>
                      <td className="py-3 px-4 font-bold tabular-nums">
                        {u.project_count || 0}
                      </td>
                      <td className="py-3 px-4">
                        {u.is_suspended ? (
                          <span className="px-2.5 py-1 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] font-bold text-[11px]">
                            Đã khóa
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-[#2ECC71]/15 text-[#15803D] font-bold text-[11px]">
                            Hoạt động
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={updatingUserId === u.id}
                          onClick={() => handleToggleUserSuspend(u)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                            u.is_suspended
                              ? "bg-[#2ECC71] hover:bg-[#25b862] text-white"
                              : "bg-[#FF5A5F]/15 hover:bg-[#FF5A5F] text-[#FF5A5F] hover:text-white"
                          }`}
                        >
                          {u.is_suspended ? (
                            <>
                              <Unlock className="h-3.5 w-3.5" /> Mở khóa
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5" /> Khóa User
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* All Projects Feature Control */}
        <div className="rounded-[24px] bg-white p-6 shadow-[0_16px_34px_-10px_rgba(21,101,192,0.16)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <FolderKanban className="h-5 w-5 text-[#1565C0]" />
              <h2 className="text-base font-bold text-[#0F172A]">
                Quản lý &amp; Điều chỉnh Tính năng Tất cả Dự án
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#64748B]">
              {overview?.projects.length || 0} dự án
            </span>
          </div>

          <div className="space-y-3">
            {overview?.projects.map((p) => {
              const draft = projectDrafts[p.id];
              if (!draft) return null;
              return (
                <div
                  key={p.id}
                  className="rounded-2xl bg-[#F4F8FD] border border-[#EFF6FF] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 text-[#1565C0]" />
                        <span className="font-bold text-sm text-[#0F172A]">
                          {p.name}
                        </span>
                        <code className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white text-[#1565C0]">
                          {p.wit_api_key_prefix}...
                        </code>
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        Chủ sở hữu:{" "}
                        <span className="font-mono text-[#0F172A]">
                          {p.owner_email || "Hệ thống / Chưa gán"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          ["is_active", "Kích hoạt"],
                          ["honeypot_enabled", "Honeypot"],
                          ["canary_enabled", "Canary"],
                        ] as const
                      ).map(([field, label]) => (
                        <button
                          key={field}
                          type="button"
                          onClick={() =>
                            setProjectDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...prev[p.id], [field]: !draft[field] },
                            }))
                          }
                          className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                            draft[field]
                              ? "bg-[#2ECC71]/20 text-[#15803D]"
                              : "bg-slate-200 text-[#64748B]"
                          }`}
                        >
                          {label}: {draft[field] ? "BẬT" : "TẮT"}
                        </button>
                      ))}

                      <button
                        type="button"
                        disabled={savingProjectId === p.id}
                        onClick={() => handleSaveProject(p)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-semibold transition disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingProjectId === p.id ? "Đang lưu..." : "Lưu thay đổi"}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                        Vai diễn Honeypot
                      </label>
                      <input
                        type="text"
                        value={draft.honeypot_persona}
                        onChange={(e) =>
                          setProjectDrafts((prev) => ({
                            ...prev,
                            [p.id]: {
                              ...prev[p.id],
                              honeypot_persona: e.target.value,
                            },
                          }))
                        }
                        className="w-full bg-white border border-[#EFF6FF] rounded-xl px-3 py-2 text-xs text-[#0F172A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                        Telegram Chat ID
                      </label>
                      <input
                        type="text"
                        value={draft.telegram_chat_id}
                        onChange={(e) =>
                          setProjectDrafts((prev) => ({
                            ...prev,
                            [p.id]: {
                              ...prev[p.id],
                              telegram_chat_id: e.target.value,
                            },
                          }))
                        }
                        placeholder="Dùng mặc định hệ thống nếu trống"
                        className="w-full bg-white border border-[#EFF6FF] rounded-xl px-3 py-2 text-xs font-mono text-[#0F172A]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

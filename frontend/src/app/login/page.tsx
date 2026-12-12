"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { usePortal } from "@/components/PortalContext";
import { BrandWordmark } from "@/components/BrandWordmark";
import { DigitalTwinCanvas } from "@/components/twin/DigitalTwinCanvas";
import {
  getSupabaseBrowserClient,
  isSupabaseOAuthConfigured,
} from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, loadingAuth } = usePortal();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const oauthReady = isSupabaseOAuthConfigured();

  useEffect(() => {
    if (!loadingAuth && currentUser) {
      router.replace("/portal");
    }
  }, [loadingAuth, currentUser, router]);

  const handleGoogleLogin = async () => {
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Chưa cấu hình NEXT_PUBLIC_SUPABASE_ANON_KEY để đăng nhập Google."
      );
      return;
    }
    setSigningIn(true);
    try {
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/portal`
          : undefined;
      const { error: authErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (authErr) {
        setError(authErr.message);
        setSigningIn(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể kết nối Google OAuth"
      );
      setSigningIn(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#E6EEF9] flex items-center justify-center p-4">
      {/* Blurred Auto-Rotating 3D Digital Twin Fortress Backdrop */}
      <div className="fixed inset-0 z-0">
        <DigitalTwinCanvas blurred autoRotate />
      </div>

      {/* Glassmorphism Google OAuth Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white/82 backdrop-blur-2xl border border-white/90 shadow-[0_24px_60px_rgba(15,23,42,0.18)] p-8 sm:p-10 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] hover:underline transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Trang giới thiệu</span>
          </Link>
          <span className="px-2.5 py-0.5 rounded-full bg-blue-50/90 border border-blue-200/80 text-[#2563EB] text-[10px] font-bold uppercase tracking-wider">
            Google OAuth
          </span>
        </div>

        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/wit-gate-logo.png"
              alt="WIT-Gate Logo"
              className="w-12 h-12 object-contain drop-shadow-sm"
            />
            <BrandWordmark subtitle="AI DEFENSE" size="md" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50/90 border border-blue-200/80 text-[#2563EB] text-[11px] font-bold">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>3D Isometric Digital Twin Portal</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] leading-[1.4] pt-1">
            Đăng nhập vào
            <br />
            Hệ thống Bảo{"\u00A0"}vệ{"\u00A0"}AI
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            Sử dụng tài khoản Google để quản lý dự án, giám sát Honeypot 3 tầng
            và theo dõi truy vết Canary theo thời gian thực.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-600">
            {error}
          </div>
        )}

        {!oauthReady && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
            <strong>Lưu ý cấu hình:</strong> Thêm{" "}
            <code className="font-mono font-bold">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            và bật Google Auth trong Supabase để kích hoạt đăng nhập.
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={signingIn || loadingAuth}
          className="w-full h-12 px-6 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-[#2563EB] text-[#0F172A] text-sm font-bold shadow-[0_6px_20px_rgba(15,23,42,0.08)] flex items-center justify-center gap-3 transition disabled:opacity-50"
        >
          {/* Official 4-color Google G SVG */}
          <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>
            {signingIn
              ? "Đang chuyển hướng tới Google..."
              : "Tiếp tục với Google"}
          </span>
        </button>

        <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-[#64748B]">
          <span>Bảo mật OAuth 2.0 · AES-256</span>
          <Link
            href="/super-admin"
            className="inline-flex items-center gap-1 font-bold text-[#2563EB] hover:underline"
          >
            <Lock className="h-3 w-3" />
            <span>Đăng nhập Super Admin</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

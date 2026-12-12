"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Shield, ShieldCheck } from "lucide-react";
import { usePortal } from "@/components/PortalContext";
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
      router.replace("/");
    }
  }, [loadingAuth, currentUser, router]);

  const handleGoogleLogin = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Chưa cấu hình NEXT_PUBLIC_SUPABASE_ANON_KEY để kích hoạt đăng nhập Google."
      );
      return;
    }
    setSigningIn(true);
    setError(null);
    try {
      const { error: authErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/login`,
        },
      });
      if (authErr) throw authErr;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đăng nhập Google thất bại."
      );
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F8FD] via-[#FFFFFF] to-[#EFF6FF] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[28px] bg-white p-8 border border-white/90 shadow-[0_24px_60px_-15px_rgba(21,101,192,0.22)] space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1565C0] to-[#29B6F6] text-white flex items-center justify-center shadow-[0_12px_24px_-6px_rgba(21,101,192,0.45)]">
            <Shield className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
              WIT-Gate Portal
            </h1>
            <p className="text-xs text-[#64748B] mt-1">
              Nền tảng Bảo vệ AI Reverse Proxy &amp; Active Honeypot
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F4F8FD] border border-[#EFF6FF] p-4 text-xs text-[#6B6B85] space-y-1.5">
          <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#2ECC71]" />
            Đăng nhập tài khoản Google để bắt đầu
          </div>
          <p className="leading-relaxed">
            Mỗi người dùng được cấp không gian quản lý Dự án AI, Khóa API, Bản đồ Truy vết và Danh sách Thiết bị bị khóa riêng biệt.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-[#FF5A5F]/10 border border-[#FF5A5F]/20 px-4 py-3 text-xs font-semibold text-[#FF5A5F]">
            {error}
          </div>
        )}

        {!oauthReady && (
          <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-4 py-3 text-xs text-[#92400E] leading-relaxed">
            <strong>Lưu ý cấu hình:</strong> Hãy thêm{" "}
            <code className="font-mono font-bold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            vào môi trường Frontend và bật nhà cung cấp <strong>Google</strong> trong Supabase Auth để kích hoạt nút đăng nhập Google.
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={signingIn || loadingAuth}
          className="w-full py-3.5 px-5 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white font-semibold text-sm shadow-[0_12px_28px_-8px_rgba(21,101,192,0.5)] flex items-center justify-center gap-3 transition disabled:opacity-50"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24">
            <path
              fill="#FFFFFF"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          {signingIn ? "Đang chuyển hướng tới Google..." : "Đăng nhập bằng Google"}
        </button>

        <div className="pt-3 border-t border-[#F4F8FD] flex items-center justify-between text-xs">
          <span className="text-[#64748B]">Dành cho lập trình viên nền tảng</span>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 font-bold text-[#1565C0] hover:text-[#0D47A1]"
          >
            <Lock className="h-3.5 w-3.5" />
            Trang Super Admin
          </Link>
        </div>
      </div>
    </div>
  );
}

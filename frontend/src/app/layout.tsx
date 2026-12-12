import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { PortalProvider } from "@/components/PortalContext";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "WIT-Gate | Cổng Bảo Vệ AI & Bẫy Mật Chủ Động",
  description:
    "Hệ thống Reverse Proxy bảo vệ mô hình AI tương thích OpenAI SDK, phát hiện Prompt Injection 2 tầng và truy vết kẻ tấn công bằng Canary Token.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans bg-[#2E4455] text-[#1E293B] antialiased`}
      >
        <PortalProvider>
          <AppShell>{children}</AppShell>
        </PortalProvider>
      </body>
    </html>
  );
}

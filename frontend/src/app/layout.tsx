import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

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
    <html lang="vi" className="dark">
      <body className={`${inter.className} bg-navy-950 text-slate-100 antialiased`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

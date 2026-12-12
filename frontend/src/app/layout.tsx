import type { Metadata } from "next";
import { Be_Vietnam_Pro, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { PortalProvider } from "@/components/PortalContext";
import { DigitalTwinProvider } from "@/components/twin/DigitalTwinContext";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  variable: "--font-be-vietnam",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "WIT-Gate | Nền tảng Bảo vệ AI & Honeypot Chủ động cho Doanh nghiệp",
  description:
    "Cổng bảo vệ mô hình AI tương thích OpenAI SDK, phát hiện Prompt Injection theo ngữ cảnh, đánh lừa Honeypot 3 tầng, truy vết Canary Forensics và khóa thiết bị qua guard.js.",
  openGraph: {
    title: "WIT-Gate | AI Defense & Active Honeypot Platform",
    description:
      "Bảo vệ chatbot & hệ thống AI doanh nghiệp chủ động trước Prompt Injection, rò rỉ dữ liệu và giả mạo Admin chỉ với 1 dòng tích hợp.",
    type: "website",
    locale: "vi_VN",
    siteName: "WIT-Gate",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body
        className={`${beVietnamPro.variable} ${inter.variable} ${jetbrainsMono.variable} font-sans bg-[var(--color-surface)] text-[var(--color-text-heading)] antialiased`}
      >
        <PortalProvider>
          <DigitalTwinProvider>
            <AppShell>{children}</AppShell>
          </DigitalTwinProvider>
        </PortalProvider>
      </body>
    </html>
  );
}

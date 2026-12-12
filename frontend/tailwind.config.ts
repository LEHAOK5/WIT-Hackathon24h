import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        techBlue: "#2563EB",
        techBlueDark: "#1565C0",
        techCyan: "#29B6F6",
        surfaceMain: "#FFFFFF",
        surfaceIce: "#F4F8FD",
        surfaceSoft: "#F8FAFC",
        ink: "#0F172A",
        mutedInk: "#475569",
        subtleInk: "#64748B",
        safeGreen: "#10B981",
        coralRed: "#EF4444",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        corporate: "0 6px 24px rgba(21, 101, 192, 0.06)",
        "corporate-lg": "0 14px 36px rgba(21, 101, 192, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;

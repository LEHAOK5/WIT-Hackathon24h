import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "var(--color-primary)",
        primaryHover: "var(--color-primary-hover)",
        primaryLight: "var(--color-primary-light)",
        accentOrange: "var(--color-accent)",
        surface: "var(--color-surface)",
        surfaceAlt: "var(--color-surface-alt)",
        borderToken: "var(--color-border)",
        heading: "var(--color-text-heading)",
        bodyText: "var(--color-text-body)",
        mutedText: "var(--color-text-muted)",
        techBlue: "#365DFF",
        techBlueDark: "#2A4AD6",
        techCyan: "#29B6F6",
        ink: "#0F172A",
        mutedInk: "#475569",
        subtleInk: "#94A3B8",
        safeGreen: "#10B981",
        coralRed: "#EF4444",
      },
      fontFamily: {
        sans: [
          "var(--font-be-vietnam)",
          "var(--font-inter)",
          "system-ui",
          "sans-serif",
        ],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        saas: "0 10px 30px rgba(15, 23, 42, 0.08)",
        "saas-lg": "0 18px 42px rgba(54, 93, 255, 0.14)",
        corporate: "0 6px 24px rgba(21, 101, 192, 0.06)",
      },
      maxWidth: {
        container: "1200px",
      },
    },
  },
  plugins: [],
};

export default config;

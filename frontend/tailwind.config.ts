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
        indigoPrimary: "#4B3B9B",
        indigoHover: "#3D2F82",
        cyanAccent: "#38D9D6",
        lavenderPanel: "#EDEAF8",
        lavenderSoft: "#F2EFFA",
        ink: "#1A1A2E",
        mutedInk: "#8E8EA9",
        safeGreen: "#2ECC71",
        coralRed: "#FF5A5F",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        fintech: "0 12px 32px -8px rgba(75, 59, 155, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;

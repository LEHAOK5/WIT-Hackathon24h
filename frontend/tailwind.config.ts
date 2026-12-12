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
        shell: "#2E4455",
        "card-soft": "#F6F8FA",
        "teal-primary": "#1B8083",
        "teal-deep": "#105E62",
        "teal-soft": "#E6F4F4",
        "peach-card": "#FCEAE0",
        "peach-accent": "#F58634",
        ink: "#1E293B",
        muted: "#64748B",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;

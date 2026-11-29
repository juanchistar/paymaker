import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        surface: {
          DEFAULT: "#07090E",
          elevated: "#0D111A",
          card: "#111726",
          subtle: "#171F33",
        },
        brand: {
          DEFAULT: "#00E5A0",
          dark: "#00C488",
          muted: "rgba(0, 229, 160, 0.12)",
        },
        usdc: {
          DEFAULT: "#38BDF8",
          muted: "rgba(56, 189, 248, 0.12)",
        },
      },
      backgroundImage: {
        "tech-grid":
          "linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px)",
      },
      backgroundSize: {
        "tech-grid": "40px 40px",
      },
    },
  },
  plugins: [],
};

export default config;

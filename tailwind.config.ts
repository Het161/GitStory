import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      // Colors resolve to CSS variables defined in globals.css (per-theme).
      // Solid colors use raw RGB channels + <alpha-value> so Tailwind opacity
      // modifiers (e.g. bg-amber/50, text-text-primary/85) work in both themes.
      colors: {
        "bg-primary": "rgb(var(--bg-primary) / <alpha-value>)",
        "bg-secondary": "rgb(var(--bg-secondary) / <alpha-value>)",
        "bg-tertiary": "rgb(var(--bg-tertiary) / <alpha-value>)",
        "text-primary": "rgb(var(--text-primary) / <alpha-value>)",
        "text-muted": "rgb(var(--text-muted) / <alpha-value>)",
        "text-muted2": "rgb(var(--text-muted2) / <alpha-value>)",
        amber: "rgb(var(--amber) / <alpha-value>)",
        amber2: "rgb(var(--amber2) / <alpha-value>)",
        border: "var(--border)",
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-serif", "Georgia", "serif"],
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      maxWidth: {
        shell: "1180px",
      },
    },
  },
  plugins: [],
};

export default config;

"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

function SunIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  );
}

/** Dark/light theme toggle button. Sun shows in dark mode, moon in light mode. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Placeholder before mount (avoids hydration flash)
  if (!mounted) return <div className="h-8 w-8" />;

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="relative grid h-8 w-8 place-items-center rounded-md border border-border bg-bg-tertiary text-amber transition-colors hover:border-amber/40"
    >
      <span
        className={cn(
          "absolute inline-flex transition-[opacity,transform] duration-200 ease-out",
          isDark ? "scale-100 opacity-100" : "scale-50 opacity-0",
        )}
      >
        <SunIcon />
      </span>
      <span
        className={cn(
          "absolute inline-flex transition-[opacity,transform] duration-200 ease-out",
          isDark ? "scale-50 opacity-0" : "scale-100 opacity-100",
        )}
      >
        <MoonIcon />
      </span>
    </button>
  );
}

export default ThemeToggle;

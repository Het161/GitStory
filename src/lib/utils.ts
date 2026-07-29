/**
 * Join class names, dropping falsy values. Lightweight `clsx` replacement.
 */
export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

/** Format an integer with thousands separators (e.g. 2481 -> "2,481"). */
export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

/**
 * First sentence of a narrative, used as the page description and social
 * preview blurb. Falls back to a truncated opening if no sentence break is
 * found within a reasonable length.
 */
export function openingLine(narrative: string, maxLength = 200): string {
  const text = narrative.replace(/\s+/g, " ").trim();
  const match = text.match(/^.{40,}?[.!?](?=\s|$)/);
  const line = match ? match[0] : text;
  return line.length > maxLength
    ? `${line.slice(0, maxLength - 1).trimEnd()}…`
    : line;
}

/** Human-readable age of a timestamp, e.g. "3 days ago". */
export function timeAgo(date: Date): string {
  const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);
  const units: Array<[label: string, seconds: number]> = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [label, size] of units) {
    const value = Math.floor(seconds / size);
    if (value >= 1) return `${value} ${label}${value === 1 ? "" : "s"} ago`;
  }
  return "just now";
}

/** Format an ISO date string as e.g. "Mar 2019". */
export function formatMonthYear(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

/** Brand colors per language, used by the donut chart and language dots. */
const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f7df1e",
  Python: "#3572A5",
  CSS: "#563d7c",
  HTML: "#e34c26",
  Go: "#00ADD8",
  Rust: "#dea584",
};

const LANGUAGE_ALIASES: Record<string, string> = {
  TS: "#3178c6",
  JS: "#f7df1e",
};

// Fallback for unknown languages — theme-aware muted color.
const DEFAULT_LANGUAGE_COLOR = "rgb(var(--text-muted))";

/** Resolve a hex color for a language, falling back to a neutral gray. */
export function languageColor(language: string | null | undefined): string {
  if (!language) return DEFAULT_LANGUAGE_COLOR;
  return (
    LANGUAGE_COLORS[language] ??
    LANGUAGE_ALIASES[language] ??
    DEFAULT_LANGUAGE_COLOR
  );
}

/** Two-digit, zero-padded index label (e.g. 0 -> "01"). */
export function padIndex(n: number): string {
  return String(n).padStart(2, "0");
}

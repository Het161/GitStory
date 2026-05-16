import { formatNumber } from "@/lib/utils";
import type { ContributionPatterns } from "@/types";

/** Contribution-count buckets -> color (faint -> full amber). */
const LEVEL_COLORS = [
  "rgb(var(--text-primary) / 0.06)",
  "rgb(var(--amber) / 0.28)",
  "rgb(var(--amber) / 0.5)",
  "rgb(var(--amber) / 0.74)",
  "rgb(var(--amber))",
];

function level(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

/** GitHub-style contribution heatmap — 7 rows (days) x N columns (weeks). */
export default function ContributionHeatmap({
  patterns,
}: {
  patterns: ContributionPatterns;
}) {
  const days = patterns.weeklyCalendar;

  if (days.length === 0) {
    return (
      <p className="mt-8 font-mono text-sm text-text-muted">
        Contribution calendar unavailable (requires a GitHub token).
      </p>
    );
  }

  // Place each day into a [column][weekday] grid aligned to real weekdays.
  const firstWeekday = new Date(days[0].date).getUTCDay();
  const columnCount = Math.ceil((firstWeekday + days.length) / 7);
  const grid: Array<Array<{ date: string; count: number } | null>> =
    Array.from({ length: columnCount }, () =>
      Array<{ date: string; count: number } | null>(7).fill(null),
    );
  days.forEach((day, i) => {
    const slot = firstWeekday + i;
    grid[Math.floor(slot / 7)][slot % 7] = day;
  });

  return (
    <div className="mt-10">
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-[3px]">
          {grid.map((column, ci) => (
            <div key={ci} className="flex flex-col gap-[3px]">
              {column.map((day, ri) => (
                <div
                  key={ri}
                  className="h-2.5 w-2.5 rounded-[2px]"
                  style={{
                    backgroundColor: day
                      ? LEVEL_COLORS[level(day.count)]
                      : "transparent",
                  }}
                  title={
                    day
                      ? `${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`
                      : undefined
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <span className="font-mono text-xs text-text-muted">
          {formatNumber(patterns.totalLastYear)} contributions in the last year
          {patterns.longestStreak > 0
            ? ` · ${patterns.longestStreak}-day longest streak`
            : ""}
        </span>
        <span className="flex items-center gap-1.5 font-mono text-xs text-text-muted2">
          Less
          {LEVEL_COLORS.map((color, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-[2px]"
              style={{ backgroundColor: color }}
            />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

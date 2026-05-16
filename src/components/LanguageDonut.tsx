"use client";

import { useMemo, useState } from "react";
import { languageColor } from "@/lib/utils";

const RADIUS = 70;
const STROKE = 28;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface Segment {
  name: string;
  count: number;
  fraction: number;
  color: string;
  offset: number;
}

/** Pure-SVG donut chart of language distribution with a hover-aware center label. */
export default function LanguageDonut({
  languageDistribution,
}: {
  languageDistribution: Record<string, number>;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const { total, segments } = useMemo(() => {
    const entries = Object.entries(languageDistribution).sort(
      (a, b) => b[1] - a[1],
    );
    const sum = entries.reduce((acc, [, count]) => acc + count, 0);

    let running = 0;
    const items: Segment[] = entries.map(([name, count]) => {
      const fraction = sum > 0 ? count / sum : 0;
      const segment: Segment = {
        name,
        count,
        fraction,
        color: languageColor(name),
        offset: running,
      };
      running += fraction * CIRCUMFERENCE;
      return segment;
    });

    return { total: sum, segments: items };
  }, [languageDistribution]);

  if (total === 0) {
    return (
      <p className="mt-8 font-mono text-sm text-text-muted">
        Not enough language data to chart a distribution.
      </p>
    );
  }

  const active = segments.find((segment) => segment.name === hovered) ?? null;

  return (
    <div className="mt-10 flex flex-col items-center gap-10 sm:flex-row sm:gap-14">
      <div className="relative shrink-0">
        <svg
          viewBox="0 0 200 200"
          width="220"
          height="220"
          className="donut -rotate-90"
          role="img"
          aria-label="Language distribution donut chart"
        >
          {segments.map((segment) => (
            <circle
              key={segment.name}
              className="donut-seg cursor-pointer"
              cx={100}
              cy={100}
              r={RADIUS}
              fill="none"
              stroke={segment.color}
              strokeWidth={STROKE}
              strokeDasharray={`${segment.fraction * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={-segment.offset}
              onMouseEnter={() => setHovered(segment.name)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-4xl text-text-primary">
            {active ? `${Math.round(active.fraction * 100)}%` : total}
          </span>
          <span className="eyebrow mt-1">{active ? active.name : "Repos"}</span>
        </div>
      </div>

      <ul className="grid w-full gap-x-8 gap-y-3 sm:max-w-sm sm:grid-cols-2">
        {segments.map((segment) => (
          <li
            key={segment.name}
            onMouseEnter={() => setHovered(segment.name)}
            onMouseLeave={() => setHovered(null)}
            className="flex items-center justify-between gap-3 border-b border-border pb-2"
          >
            <span className="flex items-center gap-2 font-mono text-xs text-text-primary">
              <span
                className="lang-dot"
                style={{ backgroundColor: segment.color }}
              />
              {segment.name}
            </span>
            <span className="font-mono text-xs text-text-muted">
              {Math.round(segment.fraction * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

/**
 * What the server is actually doing, in order: the GitHub crawl dominates the
 * first stretch, then the model writes. Durations are deliberate estimates —
 * the page swaps in the moment generation resolves, whatever stage is showing.
 */
const STAGES = [
  { label: "Reading commits…", holdMs: 7000 },
  { label: "Finding turning points…", holdMs: 9000 },
  { label: "Writing your issue…", holdMs: Infinity },
] as const;

/** Staged progress readout shown while a story is being generated. */
export default function StagedLoader() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const { holdMs } = STAGES[stage];
    if (!Number.isFinite(holdMs)) return;
    const timer = setTimeout(() => setStage((s) => s + 1), holdMs);
    return () => clearTimeout(timer);
  }, [stage]);

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center gap-3">
        <span className="h-2 w-2 animate-ping rounded-full bg-amber" />
        <span className="eyebrow text-amber">{STAGES[stage].label}</span>
      </div>

      <div
        className="flex items-center gap-2"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={STAGES.length}
        aria-valuenow={stage + 1}
        aria-label="Story generation progress"
      >
        {STAGES.map((s, index) => (
          <span
            key={s.label}
            className={
              index <= stage
                ? "h-px w-10 bg-amber transition-colors duration-500"
                : "h-px w-10 bg-border transition-colors duration-500"
            }
          />
        ))}
      </div>
    </div>
  );
}

"use client";

import { motion } from "framer-motion";
import type { TechEvolutionEntry } from "@/types";

/** Horizontal, scrollable tech-evolution timeline with a staggered reveal. */
export default function TechTimeline({
  techEvolution,
}: {
  techEvolution: TechEvolutionEntry[];
}) {
  if (techEvolution.length === 0) {
    return (
      <p className="mt-8 font-mono text-sm text-text-muted">
        Not enough language history to chart an evolution.
      </p>
    );
  }

  return (
    <div className="tl-track mt-10 overflow-x-auto pb-5">
      <div className="relative flex min-w-max items-start">
        <div
          className="absolute left-0 right-0 top-[9px] h-px bg-border"
          aria-hidden="true"
        />
        {techEvolution.map((entry, index) => (
          <motion.div
            key={`${entry.tech}-${index}`}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              delay: index * 0.09,
              duration: 0.55,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="group flex w-[128px] shrink-0 flex-col items-center sm:w-[150px]"
          >
            <span className="relative z-10 h-[18px] w-[18px] rounded-full border-2 border-text-muted2 bg-bg-primary transition-colors duration-300 group-hover:border-amber group-hover:bg-amber" />
            <span className="mt-4 font-display text-xl text-text-primary transition-colors duration-300 group-hover:text-amber">
              {entry.tech}
            </span>
            <span className="eyebrow mt-1.5">{entry.firstSeen}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

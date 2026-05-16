"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface RevealWrapperProps {
  children: ReactNode;
  /** Delay in ms before the reveal triggers (used for staggering). */
  delay?: number;
  className?: string;
}

/** Reveals its children with a fade + rise once scrolled into view. */
export default function RevealWrapper({
  children,
  delay = 0,
  className,
}: RevealWrapperProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // No IntersectionObserver (SSR-safe / old browsers): reveal immediately.
    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("in");
      return;
    }

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            timer = window.setTimeout(() => el.classList.add("in"), delay);
            observer.unobserve(el);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [delay]);

  return (
    <div ref={ref} className={cn("reveal", className)}>
      {children}
    </div>
  );
}

"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Copies the current page URL to the clipboard and fires a toast. */
export default function ShareButton({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard may be blocked (insecure context / permissions) — toast still fires.
    }

    setCopied(true);
    window.dispatchEvent(
      new CustomEvent("show-toast", {
        detail: { message: "Link copied to clipboard" },
      }),
    );
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className={cn(
        "eyebrow inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 transition-colors hover:border-amber/50 hover:text-amber",
        copied && "border-amber/60 text-amber",
        className,
      )}
    >
      {copied ? "✓ Copied" : "↗ Share"}
    </button>
  );
}

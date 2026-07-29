"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

interface RefreshStoryButtonProps {
  username: string;
  /** Rendered when the story is too new to refresh, e.g. "2 hours ago". */
  generatedAgo: string;
  /** False while the cached story is under the 24h cooldown. */
  refreshable: boolean;
}

/**
 * Subtle "Refresh story" control. The 24h cooldown is enforced server-side in
 * the refresh route; this only mirrors it so the button reads honestly.
 */
export default function RefreshStoryButton({
  username,
  generatedAgo,
  refreshable,
}: RefreshStoryButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRefresh() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/story/refresh", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(body?.error ?? "Refresh failed");
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setError("Refresh failed");
    } finally {
      setBusy(false);
    }
  }

  const working = busy || pending;

  if (!refreshable) {
    return (
      <span className="font-mono text-xs text-text-muted2">
        Written {generatedAgo}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-3">
      <span className="font-mono text-xs text-text-muted2">
        Written {generatedAgo}
      </span>
      <button
        type="button"
        onClick={handleRefresh}
        disabled={working}
        className="ul-link font-mono text-xs text-text-muted transition-colors hover:text-amber disabled:cursor-not-allowed disabled:text-text-muted2"
      >
        {working ? "Refreshing…" : "Refresh story"}
      </button>
      {error && (
        <span className="font-mono text-xs text-text-muted">{error}</span>
      )}
    </span>
  );
}

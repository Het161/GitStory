"use client";

import { useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { StoryPDF } from "./pdf/StoryPDF";
import type { GeneratedStory, ProcessedGitHubData } from "@/types";

interface DownloadPDFButtonProps {
  story: GeneratedStory;
  data: ProcessedGitHubData;
}

/** Generates the story PDF client-side and triggers a download. */
export function DownloadPDFButton({ story, data }: DownloadPDFButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      const blob = await pdf(<StoryPDF story={story} data={data} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `gitstory-${story.username}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      // Revoke after a short delay to ensure the download starts on mobile.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error("PDF generation failed:", err);
      window.dispatchEvent(
        new CustomEvent("show-toast", {
          detail: { message: "Couldn't generate PDF — try again" },
        }),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-tertiary px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-text-primary transition-colors hover:border-amber disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <>
          <span className="inline-block h-3 w-3 animate-spin rounded-full border border-amber border-t-transparent" />
          Generating...
        </>
      ) : (
        <>
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Make PDF
        </>
      )}
    </button>
  );
}

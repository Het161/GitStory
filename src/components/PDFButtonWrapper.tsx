"use client";

import dynamic from "next/dynamic";
import type { GeneratedStory, ProcessedGitHubData } from "@/types";

/**
 * Loads DownloadPDFButton with `ssr: false` — @react-pdf/renderer is
 * browser-only. `next/dynamic` with `ssr: false` must live in a Client
 * Component, which is the sole purpose of this wrapper.
 */
const DownloadPDFButton = dynamic(
  () =>
    import("@/components/DownloadPDFButton").then((m) => m.DownloadPDFButton),
  {
    ssr: false,
    loading: () => (
      <div className="h-[42px] w-[150px] animate-pulse rounded-full bg-bg-tertiary" />
    ),
  },
);

interface PDFButtonWrapperProps {
  story: GeneratedStory;
  data: ProcessedGitHubData;
}

export default function PDFButtonWrapper(props: PDFButtonWrapperProps) {
  return <DownloadPDFButton {...props} />;
}

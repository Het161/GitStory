"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ToastDetail {
  message: string;
}

/**
 * Global toast. Mounted once in the root layout; listens for a `show-toast`
 * window event: `window.dispatchEvent(new CustomEvent("show-toast", { detail: { message } }))`.
 * Colors (amber surface, dark text) live in the `.toast` class in globals.css.
 */
export default function Toast() {
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    function handleToast(event: Event) {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      if (!detail || !detail.message) return;

      setMessage(detail.message);
      setVisible(true);

      if (timerRef.current !== undefined) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setVisible(false), 1800);
    }

    window.addEventListener("show-toast", handleToast);
    return () => {
      window.removeEventListener("show-toast", handleToast);
      if (timerRef.current !== undefined) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "toast flex items-center gap-2 rounded-lg px-5 py-3 font-mono text-xs font-medium uppercase tracking-[0.18em] shadow-2xl",
        visible && "show",
      )}
    >
      {message}
    </div>
  );
}

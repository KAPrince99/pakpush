"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BUFFER_RETURN_MESSAGES } from "@/features/buffer/constants";

type BufferConnectedNoticeProps = {
  onDone: () => void;
  message?: string;
  /** Green for Buffer flows; blue for Pakpush-only success (e.g. draft saved). */
  tone?: "buffer" | "app";
};

export function BufferConnectedNotice({
  onDone,
  message = BUFFER_RETURN_MESSAGES.connected,
  tone = "buffer",
}: BufferConnectedNoticeProps) {
  const onDoneRef = useRef(onDone);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const timer = window.setTimeout(() => onDoneRef.current(), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-connected-title"
        className="buffer-connected-pop w-full max-w-sm rounded-2xl border border-border bg-background px-6 py-8 shadow-lg"
      >
        <svg
          aria-hidden="true"
          className={
            tone === "buffer"
              ? "mx-auto h-16 w-16 text-emerald-600"
              : "mx-auto h-16 w-16 text-accent"
          }
          viewBox="0 0 64 64"
        >
          <circle
            className="buffer-connected-check-circle"
            cx="32"
            cy="32"
            r="26"
          />
          <path
            className="buffer-connected-check-mark"
            d="M20 33.5 28.5 42 45 24"
          />
        </svg>
        <h2
          id="buffer-connected-title"
          className="mt-4 text-center text-lg font-semibold"
        >
          {message}
        </h2>
      </div>
    </div>,
    document.body,
  );
}

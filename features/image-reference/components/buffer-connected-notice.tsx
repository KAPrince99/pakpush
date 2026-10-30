"use client";

import { useEffect, useRef } from "react";
import { IMAGE_REFERENCE_BUFFER_RETURN_MESSAGES } from "@/features/image-reference/constants";

type BufferConnectedNoticeProps = {
  onDone: () => void;
  message?: string;
};

export function BufferConnectedNotice({
  onDone,
  message = IMAGE_REFERENCE_BUFFER_RETURN_MESSAGES.connected,
}: BufferConnectedNoticeProps) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const timer = window.setTimeout(() => onDoneRef.current(), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-connected-title"
        className="buffer-connected-pop w-full max-w-sm rounded-2xl border border-border bg-background px-6 py-8 shadow-lg"
      >
        <svg
          aria-hidden="true"
          className="mx-auto h-16 w-16 text-emerald-600"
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
    </div>
  );
}

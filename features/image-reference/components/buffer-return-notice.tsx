"use client";

import { Button } from "@/components/ui/button";

type BufferReturnNoticeProps = {
  message: string;
  onClose: () => void;
  error?: boolean;
};

export function BufferReturnNotice({
  message,
  onClose,
  error = true,
}: BufferReturnNoticeProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-return-title"
        className="buffer-connected-pop w-full max-w-sm rounded-2xl border border-border bg-background px-6 py-8 shadow-lg"
      >
        {error ? (
          <svg
            aria-hidden="true"
            className="mx-auto h-16 w-16 text-red-600"
            viewBox="0 0 64 64"
          >
            <circle
              className="buffer-connected-check-circle"
              cx="32"
              cy="32"
              r="26"
            />
            <path className="buffer-error-mark" d="M22 22 42 42" />
            <path className="buffer-error-mark" d="M42 22 22 42" />
          </svg>
        ) : null}
        <h2
          id="buffer-return-title"
          className={
            error
              ? "mt-4 text-center text-lg font-semibold"
              : "text-center text-lg font-semibold"
          }
        >
          {message}
        </h2>
        <div className="mt-6 flex justify-center">
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

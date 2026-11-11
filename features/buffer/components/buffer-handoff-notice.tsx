"use client";

import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import {
  BUFFER_CHECK_AGAIN_LABEL,
  BUFFER_CHECKING_MESSAGE,
  BUFFER_NO_ACCOUNTS_BODY,
  BUFFER_NO_ACCOUNTS_TITLE,
} from "@/features/buffer/constants";

type BufferHandoffNoticeProps = {
  phase: "checking" | "waiting";
  onCheck: () => void;
  onClose: () => void;
};

export function BufferHandoffNotice({
  phase,
  onCheck,
  onClose,
}: BufferHandoffNoticeProps) {
  const checking = phase === "checking";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-handoff-title"
        className="w-full max-w-xl rounded-lg border border-border bg-background px-6 py-7 shadow-lg sm:px-8 sm:py-8"
      >
        {checking ? (
          <div
            className="flex flex-col items-center gap-4 py-4"
            role="status"
            aria-live="polite"
          >
            <PakpushSpinner className="size-7" tone="onSurface" />
            <h2
              id="buffer-handoff-title"
              className="text-center text-xl font-semibold tracking-tight sm:text-2xl"
            >
              {BUFFER_CHECKING_MESSAGE}
            </h2>
          </div>
        ) : (
          <h2
            id="buffer-handoff-title"
            className="text-xl font-semibold tracking-tight sm:text-2xl"
          >
            {BUFFER_NO_ACCOUNTS_TITLE}
          </h2>
        )}
        {checking ? null : (
          <>
            <p className="mt-4 text-base leading-relaxed text-muted">
              {BUFFER_NO_ACCOUNTS_BODY}
            </p>
            <div className="mt-7 flex items-center justify-end gap-3">
              <Button type="button" variant="ghost" onClick={onClose}>
                Close
              </Button>
              <Button
                type="button"
                className="bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
                onClick={onCheck}
              >
                {BUFFER_CHECK_AGAIN_LABEL}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

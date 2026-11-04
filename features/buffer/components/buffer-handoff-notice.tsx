"use client";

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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-handoff-title"
        className="w-full max-w-md rounded-2xl border border-border bg-background p-5 shadow-lg"
      >
        <h2
          id="buffer-handoff-title"
          className={
            checking
              ? "text-center text-lg font-semibold"
              : "text-lg font-semibold"
          }
        >
          {checking
            ? BUFFER_CHECKING_MESSAGE
            : BUFFER_NO_ACCOUNTS_TITLE}
        </h2>
        {checking ? null : (
          <>
            <p className="mt-3 text-sm text-muted">
              {BUFFER_NO_ACCOUNTS_BODY}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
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

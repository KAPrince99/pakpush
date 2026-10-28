"use client";

import { Button } from "@/components/ui/button";
import {
  IMAGE_REFERENCE_BUFFER_CHECK_AGAIN_LABEL,
  IMAGE_REFERENCE_BUFFER_CHECKING_MESSAGE,
  IMAGE_REFERENCE_BUFFER_NO_ACCOUNTS_BODY,
  IMAGE_REFERENCE_BUFFER_NO_ACCOUNTS_TITLE,
} from "@/features/image-reference/constants";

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
            ? IMAGE_REFERENCE_BUFFER_CHECKING_MESSAGE
            : IMAGE_REFERENCE_BUFFER_NO_ACCOUNTS_TITLE}
        </h2>
        {checking ? null : (
          <>
            <p className="mt-3 text-sm text-muted">
              {IMAGE_REFERENCE_BUFFER_NO_ACCOUNTS_BODY}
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
                {IMAGE_REFERENCE_BUFFER_CHECK_AGAIN_LABEL}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

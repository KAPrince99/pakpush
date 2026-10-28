"use client";

import { Button } from "@/components/ui/button";

type BufferReturnNoticeProps = {
  message: string;
  onClose: () => void;
};

export function BufferReturnNotice({ message, onClose }: BufferReturnNoticeProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-return-title"
        className="buffer-connected-pop w-full max-w-sm rounded-2xl border border-border bg-background px-6 py-8 shadow-lg"
      >
        <h2
          id="buffer-return-title"
          className="text-center text-lg font-semibold"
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

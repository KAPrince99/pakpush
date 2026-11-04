"use client";

import { Button } from "@/components/ui/button";

type BufferGuideProps = {
  title: string;
  body: string;
  actionLabel: string;
  note: string;
  blocked: boolean;
  blockedMessage: string;
  onClose: () => void;
  onAction: () => void;
};

export function BufferGuide({
  title,
  body,
  actionLabel,
  note,
  blocked,
  blockedMessage,
  onClose,
  onAction,
}: BufferGuideProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-guide-title"
        className="w-full max-w-md rounded-2xl border border-border bg-background p-5 shadow-lg"
      >
        <h2 id="buffer-guide-title" className="text-lg font-semibold">
          {title}
        </h2>
        <p className="mt-3 text-sm text-muted">{body}</p>
        <p className="mt-3 text-sm">{note}</p>
        {blocked ? (
          <p className="mt-3 text-sm text-red-600">{blockedMessage}</p>
        ) : null}
        <div className="mt-5 flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            className="bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

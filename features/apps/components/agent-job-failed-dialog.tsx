"use client";

import { Button } from "@/components/ui/button";

export function AgentJobFailedDialog({
  reason,
  onClose,
}: {
  reason: string;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="On-model image failed"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border bg-elevated p-6 shadow-xl"
      >
        <h2 className="text-base font-semibold text-foreground">
          On-model image failed
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">{reason}</p>
        <div className="mt-6 flex justify-end">
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

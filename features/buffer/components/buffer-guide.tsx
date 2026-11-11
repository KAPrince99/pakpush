"use client";

import { Button } from "@/components/ui/button";
import { BufferActionButton } from "@/features/buffer/components/buffer-action-button";
import type { BufferGuideStep } from "@/features/buffer/constants";

type BufferGuideProps = {
  title: string;
  intro?: string;
  body?: string;
  steps?: readonly BufferGuideStep[];
  actionLabel: string;
  note: string;
  blocked: boolean;
  blockedMessage: string;
  onClose: () => void;
  onAction: () => void;
};

export function BufferGuide({
  title,
  intro,
  body,
  steps,
  actionLabel,
  note,
  blocked,
  blockedMessage,
  onClose,
  onAction,
}: BufferGuideProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-guide-title"
        className="w-full max-w-xl rounded-lg border border-border bg-background px-6 py-7 shadow-lg sm:px-8 sm:py-8"
      >
        <h2
          id="buffer-guide-title"
          className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
        >
          {title}
        </h2>
        {intro ? (
          <p className="mt-3 text-base leading-relaxed text-muted">{intro}</p>
        ) : null}
        {steps && steps.length > 0 ? (
          <ol className="mt-6 space-y-5">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background">
                  {index + 1}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-base font-semibold text-foreground sm:text-lg">
                    {step.title}
                  </p>
                  <p className="mt-1 text-base leading-relaxed text-muted">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : body ? (
          <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-muted">
            {body}
          </p>
        ) : null}
        <p className="mt-6 text-base text-muted">{note}</p>
        {blocked ? (
          <p className="mt-3 text-base text-red-600">{blockedMessage}</p>
        ) : null}
        <div className="mt-7 flex items-center justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
          <BufferActionButton type="button" onClick={onAction}>
            {actionLabel}
          </BufferActionButton>
        </div>
      </div>
    </div>
  );
}

"use client";

import { memo, useEffect, useRef } from "react";
import type { StudioTourCompletionContent } from "@/features/studio-tour/types";
import { cn } from "@/lib/utils";

type StudioTourCompletionModalProps = {
  content: StudioTourCompletionContent;
  exiting?: boolean;
  onAction: () => void;
};

export const StudioTourCompletionModal = memo(
  function StudioTourCompletionModal({
    content,
    exiting = false,
    onAction,
  }: StudioTourCompletionModalProps) {
    const { title } = content;
    const onActionRef = useRef(onAction);

    useEffect(() => {
      onActionRef.current = onAction;
    }, [onAction]);

    useEffect(() => {
      if (exiting) {
        return;
      }

      const timer = window.setTimeout(() => onActionRef.current(), 2000);
      return () => window.clearTimeout(timer);
    }, [exiting]);

    return (
      <div
        className={cn(
          "fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-4 sm:items-center",
          exiting ? "studio-tour-backdrop-out" : "studio-tour-backdrop-in",
        )}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="studio-tour-completion-title"
          className={cn(
            "buffer-connected-pop w-full max-w-sm rounded-2xl border border-border bg-background px-6 py-8 shadow-lg",
            exiting && "studio-tour-panel-out",
          )}
        >
          <svg
            aria-hidden="true"
            className="mx-auto h-16 w-16 text-link"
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
            id="studio-tour-completion-title"
            className="mt-4 text-center text-lg font-semibold"
          >
            {title}
          </h2>
        </div>
      </div>
    );
  },
);

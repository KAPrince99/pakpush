"use client";

import { memo } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

type StudioGenerateButtonProps = {
  canStart: boolean;
  isGenerating: boolean;
  isRegenerate?: boolean;
  label: string;
  startedAt: number | null;
  durationMs: number;
  onClick: () => void;
};

export const StudioGenerateButton = memo(function StudioGenerateButton({
  canStart,
  isGenerating,
  isRegenerate = false,
  label,
  startedAt,
  durationMs,
  onClick,
}: StudioGenerateButtonProps) {
  return (
    <button
      type="button"
      aria-busy={isGenerating}
      aria-disabled={!canStart || isGenerating}
      disabled={!canStart && !isGenerating}
      onClick={onClick}
      className={cn(
        "relative h-10 overflow-hidden text-sm font-medium text-white transition-[width,flex-grow] duration-300 ease-out",
        isGenerating
          ? "w-full flex-1 cursor-wait pointer-events-none bg-[color-mix(in_srgb,var(--link)_55%,black)]"
          : "min-w-40 shrink-0 bg-link hover:bg-link-hover disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      {isGenerating ? (
        <span
          key={startedAt ?? "generate"}
          aria-hidden="true"
          className="studio-generate-fill absolute inset-y-0 left-0 bg-link"
          style={{
            animationDuration: `${durationMs}ms`,
          }}
        />
      ) : null}
      <span
        className="relative z-10 inline-flex items-center gap-2 px-4"
        aria-live="polite"
      >
        {isRegenerate && !isGenerating ? (
          <RefreshCw aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
        ) : null}
        {label}
      </span>
    </button>
  );
});

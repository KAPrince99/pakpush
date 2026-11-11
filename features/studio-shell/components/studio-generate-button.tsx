"use client";

import { memo } from "react";
import { RefreshCw } from "lucide-react";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { cn } from "@/lib/utils";

type StudioGenerateButtonProps = {
  id?: string;
  canStart: boolean;
  isGenerating: boolean;
  isRegenerate?: boolean;
  label: string;
  onClick: () => void;
};

export const StudioGenerateButton = memo(function StudioGenerateButton({
  id,
  canStart,
  isGenerating,
  isRegenerate = false,
  label,
  onClick,
}: StudioGenerateButtonProps) {
  return (
    <button
      id={id}
      type="button"
      aria-busy={isGenerating}
      aria-disabled={!canStart || isGenerating}
      disabled={!canStart && !isGenerating}
      onClick={onClick}
      className={cn(
        "h-10 shrink-0 text-sm font-medium text-white",
        isGenerating
          ? "min-w-40 cursor-wait bg-link pointer-events-none opacity-50"
          : "min-w-40 bg-link hover:bg-link-hover disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      <span
        className="inline-flex items-center gap-2 px-4"
        aria-live="polite"
      >
        {isGenerating ? (
          <PakpushSpinner />
        ) : isRegenerate ? (
          <RefreshCw aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
        ) : null}
        {label}
      </span>
    </button>
  );
});

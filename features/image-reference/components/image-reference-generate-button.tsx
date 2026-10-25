"use client";

import { RefreshCw } from "lucide-react";
import { IMAGE_REFERENCE_MOCK_GENERATION_MS } from "@/features/image-reference/constants";
import { cn } from "@/lib/utils";

type ImageReferenceGenerateButtonProps = {
  canStart: boolean;
  isGenerating: boolean;
  isRegenerate?: boolean;
  label: string;
  startedAt: number | null;
  onClick: () => void;
};

export function ImageReferenceGenerateButton({
  canStart,
  isGenerating,
  isRegenerate = false,
  label,
  startedAt,
  onClick,
}: ImageReferenceGenerateButtonProps) {
  return (
    <button
      type="button"
      aria-busy={isGenerating}
      disabled={!canStart}
      onClick={onClick}
      className={cn(
        "relative h-10 overflow-hidden text-sm font-medium text-white transition-[width] duration-300 ease-out",
        isGenerating
          ? "w-full cursor-wait bg-[color-mix(in_srgb,var(--link)_55%,black)] disabled:pointer-events-none disabled:opacity-100"
          : "min-w-40 shrink-0 bg-link hover:bg-link-hover disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      {isGenerating ? (
        <span
          key={startedAt}
          aria-hidden="true"
          className="image-reference-generate-fill absolute inset-0 bg-link"
          style={{
            animationDuration: `${IMAGE_REFERENCE_MOCK_GENERATION_MS}ms`,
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
}

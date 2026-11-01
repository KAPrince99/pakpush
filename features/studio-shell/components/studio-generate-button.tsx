"use client";

import { memo, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  studioGenerateFillWidth,
  type StudioGenerateStage,
} from "@/features/studio-shell/generate-fill";
import { cn } from "@/lib/utils";

type StudioGenerateButtonProps = {
  canStart: boolean;
  isGenerating: boolean;
  isRegenerate?: boolean;
  label: string;
  startedAt: number | null;
  durationMs: number;
  stage: StudioGenerateStage;
  onClick: () => void;
};

export const StudioGenerateButton = memo(function StudioGenerateButton({
  canStart,
  isGenerating,
  isRegenerate = false,
  label,
  startedAt,
  durationMs,
  stage,
  onClick,
}: StudioGenerateButtonProps) {
  const [fillWidth, setFillWidth] = useState(0);

  useEffect(() => {
    if (!isGenerating) {
      return;
    }

    const started = startedAt ?? Date.now();
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    const paint = () => {
      setFillWidth(
        studioGenerateFillWidth(stage, Date.now() - started, durationMs),
      );
    };

    paint();

    if (media.matches) {
      return;
    }

    let frame = 0;
    const tick = () => {
      paint();
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(frame);
  }, [durationMs, isGenerating, stage, startedAt]);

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
          className="absolute inset-y-0 left-0 bg-link"
          style={{ width: `${fillWidth * 100}%` }}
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

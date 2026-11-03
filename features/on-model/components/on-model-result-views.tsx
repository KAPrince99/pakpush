"use client";

import { memo } from "react";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import type { OnModelResultView } from "@/features/on-model/types";
import { cn } from "@/lib/utils";

const VIEWS: { id: OnModelResultView; label: string; alt: string }[] = [
  { id: "front", label: "Front image", alt: "Generated front photo" },
  { id: "back", label: "Back image", alt: "Generated back photo" },
];

export const OnModelResultViews = memo(function OnModelResultViews() {
  const outputUrl = useOnModelStore((state) => state.outputUrl);
  const outputBackUrl = useOnModelStore((state) => state.outputBackUrl);
  const resultView = useOnModelStore((state) => state.resultView);
  const setResultView = useOnModelStore((state) => state.setResultView);
  const isGenerating = useOnModelStore(
    (state) => state.generationStatus === "processing",
  );
  const backIsGenerating = useOnModelStore(
    (state) =>
      state.generationStatus === "processing" &&
      state.outputChoice === "front_and_back" &&
      Boolean(state.outputUrl) &&
      !state.outputBackUrl,
  );
  const urls: Record<OnModelResultView, string | null> = {
    front: outputUrl,
    back: outputBackUrl,
  };

  return (
    <div
      role="radiogroup"
      aria-label="Generated photos"
      className="flex flex-col gap-4 p-4"
    >
      {VIEWS.map((view) => {
        const selected = resultView === view.id;
        const src = urls[view.id];

        if (!src) {
          if (view.id === "back" && backIsGenerating) {
            return (
              <div
                key={view.id}
                role="status"
                aria-label="Generating the back photo"
                className="flex aspect-[4/5] w-full items-center justify-center border border-border bg-surface"
              >
                <span
                  aria-hidden="true"
                  className="size-8 animate-spin rounded-full border-2 border-border border-t-foreground"
                />
              </div>
            );
          }

          return null;
        }

        return (
          <button
            key={view.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={view.label}
            disabled={isGenerating}
            onClick={() => setResultView(view.id)}
            className={cn(
              "flex aspect-[4/5] w-full items-center justify-center overflow-hidden border bg-surface p-3",
              selected ? "border-foreground" : "border-border hover:bg-hover",
              isGenerating ? "cursor-not-allowed" : "cursor-pointer",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              className="max-h-full max-w-full object-contain"
            />
          </button>
        );
      })}
    </div>
  );
});

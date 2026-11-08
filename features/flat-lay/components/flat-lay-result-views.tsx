"use client";

import { memo } from "react";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";
import { isGenerationActive } from "@/features/generations/utils";
import { cn } from "@/lib/utils";

export const FlatLayResultViews = memo(function FlatLayResultViews() {
  const activeGenerationId = useFlatLayStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useFlatLayStore(
    (state) => state.setActiveGenerationId,
  );
  const { batchGenerations, isGenerating } = useFlatLayStudioGenerate();

  return (
    <div
      role="radiogroup"
      aria-label="Generated photos"
      className="flex flex-col gap-4 p-4"
    >
      {batchGenerations.map((sibling, index) => {
        const label = `Product ${index + 1} image`;
        const selected = activeGenerationId === sibling.id;
        const src =
          sibling.status === "completed" ? sibling.outputUrl : null;
        const pending = isGenerationActive(sibling.status);

        if (!src) {
          if (pending) {
            return (
              <div
                key={sibling.id}
                role="status"
                aria-label={`Generating product ${index + 1} photo`}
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
            key={sibling.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            disabled={isGenerating}
            onClick={() => setActiveGenerationId(sibling.id)}
            className={cn(
              "relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden border bg-surface p-3",
              selected ? "border-foreground" : "border-border hover:bg-hover",
              isGenerating ? "cursor-not-allowed" : "cursor-pointer",
            )}
          >
            <StudioImage
              src={src}
              alt=""
              sizes="160px"
              className="object-contain p-3"
            />
          </button>
        );
      })}
    </div>
  );
});

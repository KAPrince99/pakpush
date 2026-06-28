"use client";

import Image from "next/image";
import type { Model } from "@/features/models/types";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { cn } from "@/lib/utils";

type ModelCardProps = {
  model: Model;
  compact?: boolean;
};

export function ModelCard({ model, compact = false }: ModelCardProps) {
  const selectedModelId = useStudioStore((state) => state.selectedModelId);
  const uploadedModel = useStudioStore((state) => state.uploadedModel);
  const setSelectedModelId = useStudioStore((state) => state.setSelectedModelId);
  const isSelected = !uploadedModel && selectedModelId === model.id;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={`Select ${model.name}`}
      onClick={() => setSelectedModelId(model.id)}
      className={cn(
        "group cursor-pointer overflow-hidden rounded-lg border bg-white text-left transition-all dark:bg-zinc-950",
        compact ? "rounded-lg" : "rounded-xl",
        isSelected
          ? "border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
          : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600",
      )}
    >
      <div
        className={cn(
          "relative bg-zinc-100 dark:bg-zinc-900",
          compact ? "h-28 sm:h-32 md:h-36 lg:h-40" : "aspect-[3/4]",
        )}
      >
        <Image
          src={model.imageUrl}
          alt={model.name}
          fill
          sizes={compact ? "160px" : "180px"}
          className="object-contain p-1 transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <div
        className={cn(
          "border-t border-zinc-200 dark:border-zinc-800",
          compact ? "px-2 py-2" : "p-3",
        )}
      >
        <p
          className={cn(
            "truncate text-sm font-medium text-zinc-900 dark:text-zinc-100",
          )}
        >
          {model.name}
        </p>
      </div>
    </button>
  );
}

"use client";

import Image from "next/image";
import type { Model } from "@/features/models/types";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { cn } from "@/lib/utils";

type ModelCardProps = {
  model: Model;
};

export function ModelCard({ model }: ModelCardProps) {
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
        "group overflow-hidden rounded-xl border bg-white text-left transition-all dark:bg-zinc-950",
        isSelected
          ? "border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
          : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600",
      )}
    >
      <div className="relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={model.imageUrl}
          alt={model.name}
          fill
          sizes="(max-width: 1024px) 50vw, 180px"
          className="object-cover transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {model.name}
        </p>
      </div>
    </button>
  );
}

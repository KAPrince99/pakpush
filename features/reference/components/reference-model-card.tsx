"use client";

import Image from "next/image";
import type { Model } from "@/features/models/types";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { cn } from "@/lib/utils";

type ReferenceModelCardProps = {
  model: Model;
};

export function ReferenceModelCard({ model }: ReferenceModelCardProps) {
  const selectedModelId = useReferenceStore((state) => state.selectedModelId);
  const uploadedModel = useReferenceStore((state) => state.uploadedModel);
  const setSelectedModelId = useReferenceStore(
    (state) => state.setSelectedModelId,
  );
  const isSelected = !uploadedModel && selectedModelId === model.id;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={`Select ${model.name}`}
      onClick={() => setSelectedModelId(model.id)}
      className={cn(
        "group cursor-pointer overflow-hidden rounded-lg border bg-white text-left transition-all dark:bg-zinc-950",
        isSelected
          ? "border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
          : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600",
      )}
    >
      <div className="relative h-28 bg-zinc-100 dark:bg-zinc-900 sm:h-32 md:h-36 lg:h-40">
        <Image
          src={model.imageUrl}
          alt={model.name}
          fill
          sizes="160px"
          className="object-contain p-1 transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <div className="border-t border-zinc-200 px-2 py-2 dark:border-zinc-800">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {model.name}
        </p>
      </div>
    </button>
  );
}

"use client";

import Image from "next/image";
import type { Model } from "@/features/models/types";
import { useOutfitReferenceStore } from "@/features/outfit-reference/store/outfit-reference-store";
import { cn } from "@/lib/utils";

type OutfitModelCardProps = {
  model: Model;
};

export function OutfitModelCard({ model }: OutfitModelCardProps) {
  const selectedModelId = useOutfitReferenceStore(
    (state) => state.selectedModelId,
  );
  const uploadedModel = useOutfitReferenceStore((state) => state.uploadedModel);
  const setSelectedModelId = useOutfitReferenceStore(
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
        "group cursor-pointer overflow-hidden rounded-lg border bg-surface text-left transition-all",
        isSelected
          ? "border-accent ring-2 ring-accent"
          : "border-border hover:border-foreground/25",
      )}
    >
      <div className="relative h-36 bg-white sm:h-40">
        <Image
          src={model.imageUrl}
          alt={model.name}
          fill
          sizes="180px"
          className="object-contain p-1 transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <div className="border-t border-border px-2 py-2">
        <p className="truncate text-sm font-medium text-foreground">
          {model.name}
        </p>
      </div>
    </button>
  );
}

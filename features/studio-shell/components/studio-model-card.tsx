"use client";

import { memo } from "react";
import type { Model } from "@/features/models/types";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { cn } from "@/lib/utils";

export const StudioModelCard = memo(function StudioModelCard({
  model,
  isSelected,
  onSelect,
}: {
  model: Model;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={`Select ${model.name}`}
      onClick={() => onSelect(model.id)}
      className={cn(
        "group cursor-pointer overflow-hidden rounded-lg border bg-surface text-left transition-all",
        isSelected
          ? "border-accent ring-2 ring-accent"
          : "border-border hover:border-foreground/25",
      )}
    >
      <div className="relative h-36 bg-white sm:h-40">
        <StudioImage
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
});

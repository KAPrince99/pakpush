"use client";

import { memo } from "react";
import type { Model } from "@/features/models/types";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { cn } from "@/lib/utils";

export const StudioModelCard = memo(function StudioModelCard({
  model,
  isSelected,
  onSelect,
  size = "md",
}: {
  model: Model;
  isSelected: boolean;
  onSelect: (id: string) => void;
  size?: "md" | "lg";
}) {
  const large = size === "lg";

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
      <div
        className={cn(
          "relative bg-white",
          large ? "h-48 sm:h-56" : "h-36 sm:h-40",
        )}
      >
        <StudioImage
          src={model.imageUrl}
          alt={model.name}
          fill
          sizes={large ? "240px" : "180px"}
          className="object-contain p-1 transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <div
        className={cn(
          "border-t border-border",
          large ? "px-3 py-2.5" : "px-2 py-2",
        )}
      >
        <p
          className={cn(
            "truncate font-medium text-foreground",
            large ? "text-base" : "text-sm",
          )}
        >
          {model.name}
        </p>
      </div>
    </button>
  );
});

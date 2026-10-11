"use client";

import Image from "next/image";
import type { Product } from "@/features/products/types";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { cn } from "@/lib/utils";

type ProductCardProps = {
  product: Product;
  compact?: boolean;
};

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const selectedProductId = useStudioStore((state) => state.selectedProductId);
  const setSelectedProductId = useStudioStore(
    (state) => state.setSelectedProductId,
  );
  const isSelected = selectedProductId === product.id;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={`Select ${product.name}`}
      onClick={() => setSelectedProductId(product.id)}
      className={cn(
        "group cursor-pointer overflow-hidden border bg-surface text-left transition-all ",
        compact ? "rounded-lg" : "rounded-xl",
        isSelected
          ? "border-accent ring-2 ring-accent"
          : "border-border hover:border-foreground/25",
      )}
    >
      <div className="relative aspect-[4/3] bg-hover">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes={compact ? "160px" : "(max-width: 1024px) 50vw, 180px"}
          className={cn(
            "object-contain transition-transform group-hover:scale-[1.02]",
            compact ? "p-2" : "p-3",
          )}
        />
      </div>
      <div
        className={cn(
          "space-y-0.5 border-t border-border ",
          compact ? "px-2 py-2" : "p-3",
        )}
      >
        <p className="text-sm font-medium text-foreground">
          {product.name}
        </p>
        <p className="text-xs text-muted">
          {product.color}
        </p>
      </div>
    </button>
  );
}

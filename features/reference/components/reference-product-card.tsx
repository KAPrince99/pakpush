"use client";

import Image from "next/image";
import type { Product } from "@/features/products/types";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { cn } from "@/lib/utils";

type ReferenceProductCardProps = {
  product: Product;
};

export function ReferenceProductCard({ product }: ReferenceProductCardProps) {
  const selectedProductId = useReferenceStore(
    (state) => state.selectedProductId,
  );
  const setSelectedProductId = useReferenceStore(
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
        "group cursor-pointer overflow-hidden rounded-lg border bg-surface text-left transition-all ",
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
          sizes="160px"
          className="object-contain p-2 transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <div className="space-y-0.5 border-t border-border px-2 py-2">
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

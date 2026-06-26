"use client";

import Image from "next/image";
import type { Product } from "@/features/products/types";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { cn } from "@/lib/utils";

type ProductCardProps = {
  product: Product;
};

export function ProductCard({ product }: ProductCardProps) {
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
        "group overflow-hidden rounded-xl border bg-white text-left transition-all dark:bg-zinc-950",
        isSelected
          ? "border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
          : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600",
      )}
    >
      <div className="relative aspect-[4/3] bg-zinc-100 dark:bg-zinc-900">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 1024px) 50vw, 180px"
          className="object-contain p-3 transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <div className="space-y-0.5 border-t border-zinc-200 p-3 dark:border-zinc-800">
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {product.name}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {product.color}
        </p>
      </div>
    </button>
  );
}

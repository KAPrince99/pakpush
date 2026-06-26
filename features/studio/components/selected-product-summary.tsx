"use client";

import Image from "next/image";
import { getProductById } from "@/features/products/catalog";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { Button } from "@/components/ui/button";

export function SelectedProductSummary() {
  const selectedProductId = useStudioStore((state) => state.selectedProductId);
  const clearSelectedProduct = useStudioStore(
    (state) => state.clearSelectedProduct,
  );

  if (!selectedProductId) {
    return null;
  }

  const product = getProductById(selectedProductId);

  if (!product) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white dark:bg-zinc-950">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="56px"
          className="object-contain p-1"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {product.name}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Selected for try-on
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={clearSelectedProduct}
        className="shrink-0"
      >
        Clear
      </Button>
    </div>
  );
}

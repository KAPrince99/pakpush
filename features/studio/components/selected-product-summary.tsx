"use client";

import Image from "next/image";
import { getActiveProduct } from "@/features/products/get-active-product";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { Button } from "@/components/ui/button";

export function SelectedProductSummary() {
  const selectedProductId = useStudioStore((state) => state.selectedProductId);
  const uploadedProduct = useStudioStore((state) => state.uploadedProduct);
  const clearSelectedProduct = useStudioStore(
    (state) => state.clearSelectedProduct,
  );

  const product = getActiveProduct({ selectedProductId, uploadedProduct });

  if (!product) {
    return null;
  }

  const isUpload = product.source === "upload";

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-hover p-3">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
        {isUpload ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-contain p-1"
          />
        ) : (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="56px"
            className="object-contain p-1"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {isUpload ? product.fileName : product.name}
        </p>
        <p className="text-xs text-muted">
          {isUpload ? "Custom glasses" : "Selected for try-on"}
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

"use client";

import { memo, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { GLASSES_CATALOG } from "@/features/products/catalog";
import type { Product, UploadedProduct } from "@/features/products/types";
import { ProductUploadZone } from "@/features/studio/components/product-upload-zone";
import {
  ProductViewTabs,
  type ProductView,
} from "@/features/studio/components/product-view-tabs";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";
import { cn } from "@/lib/utils";

const VirtualTryOnProductCard = memo(function VirtualTryOnProductCard({
  product,
  isSelected,
  onSelect,
}: {
  product: Product;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={`Select ${product.name}`}
      onClick={() => onSelect(product.id)}
      className={cn(
        "group cursor-pointer overflow-hidden rounded-lg border bg-surface text-left transition-all",
        isSelected ? "border-accent ring-2 ring-accent" : "border-border",
      )}
    >
      <div className="relative aspect-[4/3] bg-white">
        <StudioImage
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="180px"
          className="object-contain p-2 transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <div className="space-y-0.5 border-t border-border px-2 py-2">
        <p className="truncate text-sm font-medium text-foreground">
          {product.name}
        </p>
        <p className="text-xs text-muted">{product.color}</p>
      </div>
    </button>
  );
});

export const VirtualTryOnProductSheet = memo(
  function VirtualTryOnProductSheet() {
    const open = useVirtualTryOnStore((state) => state.productSheetOpen);
    const selectedProductId = useVirtualTryOnStore(
      (state) => state.selectedProductId,
    );
    const uploadedProduct = useVirtualTryOnStore(
      (state) => state.uploadedProduct,
    );
    const setSelectedProductId = useVirtualTryOnStore(
      (state) => state.setSelectedProductId,
    );
    const setUploadedProduct = useVirtualTryOnStore(
      (state) => state.setUploadedProduct,
    );
    const closeProductSheet = useVirtualTryOnStore(
      (state) => state.closeProductSheet,
    );
    const { isGenerating } = useVirtualTryOnStudioGenerate();
    const [view, setView] = useState<ProductView>("glasses");

    useEffect(() => {
      if (!open) {
        return;
      }

      function onKeyDown(event: KeyboardEvent) {
        if (event.key === "Escape") {
          closeProductSheet();
        }
      }

      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [closeProductSheet, open]);

    if (!open) {
      return null;
    }

    function handleSelect(productId: string) {
      if (isGenerating) {
        return;
      }

      const wasSelected =
        selectedProductId === productId && uploadedProduct === null;
      setSelectedProductId(productId);

      if (!wasSelected) {
        closeProductSheet();
      }
    }

    function handleUpload(product: UploadedProduct) {
      if (isGenerating) {
        return;
      }

      setUploadedProduct(product);
      closeProductSheet();
    }

    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
        onClick={closeProductSheet}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="virtual-try-on-product-sheet-title"
          className="flex max-h-[85vh] w-full max-w-lg flex-col border border-border bg-background shadow-lg"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="shrink-0 border-b border-border px-5 py-4 sm:px-6">
            <h2
              id="virtual-try-on-product-sheet-title"
              className="text-base font-medium text-foreground"
            >
              Choose glasses
            </h2>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4 sm:px-6">
            <ProductViewTabs value={view} onChange={setView} allowUpload />
            {view === "glasses" ? (
              <div className="grid grid-cols-2 gap-2">
                {GLASSES_CATALOG.map((product) => (
                  <VirtualTryOnProductCard
                    key={product.id}
                    product={product}
                    isSelected={
                      !uploadedProduct && selectedProductId === product.id
                    }
                    onSelect={handleSelect}
                  />
                ))}
              </div>
            ) : (
              <ProductUploadZone
                uploadedProduct={uploadedProduct}
                onUpload={handleUpload}
              />
            )}
          </div>
          <div className="shrink-0 flex justify-end border-t border-border px-5 py-3 sm:px-6">
            <Button
              type="button"
              variant="secondary"
              onClick={closeProductSheet}
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    );
  },
);

"use client";

import { useState } from "react";
import { AppImage } from "@/components/ui/app-image";
import { GLASSES_CATALOG } from "@/features/products/catalog";
import { ReferenceProductCard } from "@/features/reference/components/reference-product-card";
import { ReferenceSelectionBar } from "@/features/reference/components/reference-selection-bar";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { ProductUploadZone } from "@/features/studio/components/product-upload-zone";
import {
  ProductViewTabs,
  type ProductView,
} from "@/features/studio/components/product-view-tabs";

export function ReferenceProductTab() {
  const uploadedProduct = useReferenceStore((state) => state.uploadedProduct);
  const setUploadedProduct = useReferenceStore(
    (state) => state.setUploadedProduct,
  );
  const [view, setView] = useState<ProductView>(
    uploadedProduct ? "upload" : "glasses",
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ProductViewTabs value={view} onChange={setView} allowUpload />
      <ReferenceSelectionBar />

      <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-6">
        {view === "glasses" ? (
          <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2 sm:max-w-4xl sm:grid-cols-4 sm:gap-3">
            {GLASSES_CATALOG.map((product) => (
              <ReferenceProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="flex w-full max-w-xl flex-col items-center gap-6">
            {uploadedProduct ? (
              <div className="relative aspect-[4/3] w-full max-w-[280px] overflow-hidden rounded-xl bg-hover">
                <AppImage
                  src={uploadedProduct.previewUrl}
                  alt={uploadedProduct.fileName}
                  fill
                  sizes="280px"
                  className="object-contain p-4"
                />
              </div>
            ) : null}
            <ProductUploadZone
              fullPage
              uploadedProduct={uploadedProduct}
              onUpload={setUploadedProduct}
            />
          </div>
        )}
      </div>
    </div>
  );
}

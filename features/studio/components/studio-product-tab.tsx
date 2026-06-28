"use client";

import { ProductCatalog } from "@/features/studio/components/product-catalog";
import { ProductViewTabs } from "@/features/studio/components/product-view-tabs";
import { StudioSelectionBar } from "@/features/studio/components/studio-selection-bar";

export function StudioProductTab() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ProductViewTabs value="glasses" />
      <StudioSelectionBar />

      <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-6">
        <ProductCatalog />
      </div>
    </div>
  );
}

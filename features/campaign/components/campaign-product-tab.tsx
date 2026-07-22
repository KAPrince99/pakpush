"use client";

import { GLASSES_CATALOG } from "@/features/products/catalog";
import { CampaignProductCard } from "@/features/campaign/components/campaign-product-card";
import { CampaignSelectionBar } from "@/features/campaign/components/campaign-selection-bar";
import { ProductViewTabs } from "@/features/studio/components/product-view-tabs";

export function CampaignProductTab() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ProductViewTabs value="glasses" />
      <CampaignSelectionBar />

      <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-6">
        <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2 sm:max-w-4xl sm:grid-cols-4 sm:gap-3">
          {GLASSES_CATALOG.map((product) => (
            <CampaignProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </div>
  );
}

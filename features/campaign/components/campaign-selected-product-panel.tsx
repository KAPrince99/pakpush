"use client";

import Image from "next/image";
import { getActiveProduct } from "@/features/products/get-active-product";
import { useCampaignStore } from "@/features/campaign/store/campaign-store";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StudioEmptyState } from "@/features/studio/components/studio-empty-state";
import { studioIcons } from "@/features/studio/components/studio-icons";

export function CampaignSelectedProductPanel() {
  const selectedProductId = useCampaignStore(
    (state) => state.selectedProductId,
  );
  const uploadedProduct = useCampaignStore((state) => state.uploadedProduct);
  const clearSelectedProduct = useCampaignStore(
    (state) => state.clearSelectedProduct,
  );
  const product = getActiveProduct({ selectedProductId, uploadedProduct });
  const PackageIcon = studioIcons.glasses;
  const isUpload = product?.source === "upload";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Selected product</CardTitle>
        <CardDescription>
          {product
            ? isUpload
              ? "Your uploaded packshot will replace the glasses in the campaign still."
              : "These frames will replace the glasses in the campaign still."
            : "Choose glasses from the Product step or upload a custom pair."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {product ? (
          <div className="space-y-4">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[200px] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
              {isUpload ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-contain p-2"
                />
              ) : (
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  fill
                  sizes="200px"
                  className="object-contain p-2"
                />
              )}
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {isUpload ? product.fileName : product.name}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isUpload ? "Custom glasses" : product.color}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={clearSelectedProduct}
              className="w-full"
            >
              Clear selection
            </Button>
          </div>
        ) : (
          <StudioEmptyState
            icon={<PackageIcon />}
            title="No product selected"
            description="Select a pair of glasses or upload a custom packshot."
            className="py-8"
          />
        )}
      </CardContent>
    </Card>
  );
}

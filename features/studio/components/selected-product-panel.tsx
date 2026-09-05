"use client";

import Image from "next/image";
import { getActiveProduct } from "@/features/products/get-active-product";
import { useStudioStore } from "@/features/studio/store/studio-store";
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

export function SelectedProductPanel() {
  const selectedProductId = useStudioStore((state) => state.selectedProductId);
  const uploadedProduct = useStudioStore((state) => state.uploadedProduct);
  const clearSelectedProduct = useStudioStore(
    (state) => state.clearSelectedProduct,
  );

  const product = getActiveProduct({ selectedProductId, uploadedProduct });
  const GlassesIcon = studioIcons.glasses;
  const isUpload = product?.source === "upload";

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Selected product</CardTitle>
        <CardDescription>
          {product
            ? isUpload
              ? "Your uploaded packshot is the source of truth for this take."
              : "Shape, color, and design stay exact in generation."
            : "Choose glasses from the grid or upload a custom pair."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {product ? (
          <div className="space-y-4">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[220px] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
              {isUpload ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-contain p-4"
                />
              ) : (
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  fill
                  sizes="220px"
                  className="object-contain p-4"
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
            icon={<GlassesIcon />}
            title="No product selected"
            description="Pick catalog glasses or upload a custom packshot."
            className="py-8"
          />
        )}
      </CardContent>
    </Card>
  );
}

"use client";

import Image from "next/image";
import { getProductById } from "@/features/products/catalog";
import { useReferenceStore } from "@/features/reference/store/reference-store";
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

export function ReferenceSelectedProductPanel() {
  const selectedProductId = useReferenceStore(
    (state) => state.selectedProductId,
  );
  const clearSelectedProduct = useReferenceStore(
    (state) => state.clearSelectedProduct,
  );
  const product = selectedProductId
    ? getProductById(selectedProductId)
    : undefined;
  const PackageIcon = studioIcons.glasses;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Selected product</CardTitle>
        <CardDescription>
          {product
            ? "Your avatar will wear these glasses in the locked scene."
            : "Choose glasses from the Product step."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {product ? (
          <div className="space-y-4">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[200px] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
              <Image
                src={product.imageUrl}
                alt={product.name}
                fill
                sizes="200px"
                className="object-contain p-2"
              />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {product.name}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {product.color}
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
            description="Select a pair of glasses to continue."
            className="py-8"
          />
        )}
      </CardContent>
    </Card>
  );
}

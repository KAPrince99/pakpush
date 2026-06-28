"use client";

import Image from "next/image";
import { getProductById } from "@/features/products/catalog";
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
  const clearSelectedProduct = useStudioStore(
    (state) => state.clearSelectedProduct,
  );

  const product = selectedProductId
    ? getProductById(selectedProductId)
    : undefined;
  const GlassesIcon = studioIcons.glasses;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Selected product</CardTitle>
        <CardDescription>
          {product
            ? "Shape, color, and design stay exact in generation."
            : "Choose glasses from the grid."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {product ? (
          <div className="space-y-4">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[220px] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
              <Image
                src={product.imageUrl}
                alt={product.name}
                fill
                sizes="220px"
                className="object-contain p-4"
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
            icon={<GlassesIcon />}
            title="No product selected"
            description="Pick the exact glasses you want in the campaign photo."
            className="py-8"
          />
        )}
      </CardContent>
    </Card>
  );
}

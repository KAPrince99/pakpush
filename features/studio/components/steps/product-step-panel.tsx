"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProductCatalog } from "@/features/studio/components/product-catalog";
import { SelectedProductSummary } from "@/features/studio/components/selected-product-summary";

export function ProductStepPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Product</CardTitle>
        <CardDescription>
          Choose the glasses for your campaign photo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SelectedProductSummary />
        <ProductCatalog />
      </CardContent>
    </Card>
  );
}

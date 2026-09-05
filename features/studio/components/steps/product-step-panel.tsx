"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProductCatalog } from "@/features/studio/components/product-catalog";
import { ProductUploadZone } from "@/features/studio/components/product-upload-zone";
import { SelectedProductSummary } from "@/features/studio/components/selected-product-summary";
import { useStudioStore } from "@/features/studio/store/studio-store";

export function ProductStepPanel() {
  const uploadedProduct = useStudioStore((state) => state.uploadedProduct);
  const setUploadedProduct = useStudioStore((state) => state.setUploadedProduct);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Product</CardTitle>
        <CardDescription>
          Choose catalog glasses or upload a custom packshot.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SelectedProductSummary />
        <ProductUploadZone
          uploadedProduct={uploadedProduct}
          onUpload={setUploadedProduct}
        />
        <ProductCatalog />
      </CardContent>
    </Card>
  );
}

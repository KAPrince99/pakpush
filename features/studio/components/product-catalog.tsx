"use client";

import { GLASSES_CATALOG } from "@/features/products/catalog";
import { ProductCard } from "@/features/studio/components/product-card";

export function ProductCatalog() {
  return (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2 sm:max-w-4xl sm:grid-cols-4 sm:gap-3">
      {GLASSES_CATALOG.map((product) => (
        <ProductCard key={product.id} product={product} compact />
      ))}
    </div>
  );
}

"use client";

import { GLASSES_CATALOG } from "@/features/products/catalog";
import { ProductCard } from "@/features/studio/components/product-card";

export function ProductCatalog() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {GLASSES_CATALOG.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

import {
  CUSTOM_PRODUCT_NAME,
  CUSTOM_PRODUCT_REF,
  getProductById,
} from "@/features/products/catalog";
import type { Product } from "@/features/products/types";
import type { VirtualTryOnGeneration } from "@/types/virtual-try-on-generation";

/**
 * Preset glasses come from GLASSES_CATALOG; uploads are a custom packshot URL.
 * StudioShell VTO only sends person photo + this packshot (no side/shape inputs).
 */
export function resolveVirtualTryOnProduct(
  generation: Pick<
    VirtualTryOnGeneration,
    "product_source" | "product_ref" | "product_image_url"
  >,
): Product | undefined {
  if (generation.product_source === "upload") {
    if (!generation.product_image_url) {
      return undefined;
    }

    return {
      id: CUSTOM_PRODUCT_REF,
      name: CUSTOM_PRODUCT_NAME,
      color: "Custom",
      imageUrl: generation.product_image_url,
      category: "glasses",
    };
  }

  return generation.product_ref
    ? getProductById(generation.product_ref)
    : undefined;
}

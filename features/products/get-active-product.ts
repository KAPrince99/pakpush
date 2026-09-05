import {
  CUSTOM_PRODUCT_NAME,
  getProductById,
} from "@/features/products/catalog";
import type {
  ActiveProduct,
  UploadedProduct,
} from "@/features/products/types";

type ProductSelectionState = {
  selectedProductId: string | null;
  uploadedProduct: UploadedProduct | null;
};

export function getActiveProduct(
  state: ProductSelectionState,
): ActiveProduct | null {
  if (state.uploadedProduct) {
    return {
      imageUrl: state.uploadedProduct.previewUrl,
      name: CUSTOM_PRODUCT_NAME,
      color: "Custom",
      source: "upload",
      fileName: state.uploadedProduct.fileName,
    };
  }

  if (state.selectedProductId) {
    const product = getProductById(state.selectedProductId);

    if (!product) {
      return null;
    }

    return {
      imageUrl: product.imageUrl,
      name: product.name,
      color: product.color,
      source: "preset",
    };
  }

  return null;
}

export function hasActiveProduct(state: ProductSelectionState): boolean {
  return state.uploadedProduct !== null || state.selectedProductId !== null;
}

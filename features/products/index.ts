export {
  CUSTOM_PRODUCT_NAME,
  CUSTOM_PRODUCT_REF,
  CUSTOM_PRODUCT_SIDE_IMAGE_URL,
  GLASSES_CATALOG,
  buildCustomProduct,
  getProductById,
  isCustomProduct,
  isCustomProductRef,
  resolveProductForGeneration,
} from "@/features/products/catalog";
export { getActiveProduct, hasActiveProduct } from "@/features/products/get-active-product";
export type {
  ActiveProduct,
  Product,
  ProductCategory,
  ProductDimensions,
  UploadedProduct,
} from "@/features/products/types";

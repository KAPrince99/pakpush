export const CATALOG_ITEM_TYPES = ["product", "top", "bottom"] as const;

export type CatalogItemType = (typeof CATALOG_ITEM_TYPES)[number];

export const CATALOG_ITEM_TYPE_LABELS: Record<CatalogItemType, string> = {
  product: "Product",
  top: "Top",
  bottom: "Bottom",
};

export const CATALOG_NAME_MAX_LENGTH = 80;

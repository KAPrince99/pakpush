import type { CatalogItemType } from "@/features/catalog/constants";

export type CatalogItem = {
  id: string;
  name: string;
  type: CatalogItemType;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
};

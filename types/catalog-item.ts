import type { Database } from "@/types/database";

export type UserCatalogItem =
  Database["public"]["Tables"]["user_catalog_items"]["Row"];

export type UserCatalogItemInsert =
  Database["public"]["Tables"]["user_catalog_items"]["Insert"];

export type UserCatalogItemUpdate =
  Database["public"]["Tables"]["user_catalog_items"]["Update"];

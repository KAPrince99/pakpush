import type { Database } from "@/types/database";

export type UserBrandSettings =
  Database["public"]["Tables"]["user_brand_settings"]["Row"];

export type UserBrandSettingsUpsert =
  Database["public"]["Tables"]["user_brand_settings"]["Insert"];

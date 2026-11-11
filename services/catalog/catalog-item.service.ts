import "server-only";

import { randomUUID } from "node:crypto";
import type { CatalogItemType } from "@/features/catalog/constants";
import type { CatalogItem } from "@/features/catalog/types";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  createCatalogItemInputSchema,
  updateCatalogItemInputSchema,
  type CreateCatalogItemInput,
  type UpdateCatalogItemInput,
} from "@/schemas/catalog/catalog-item.schema";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
  uploadCatalogItemImage,
} from "@/services/storage";
import type { UserCatalogItem } from "@/types/catalog-item";

const CATALOG_ITEM_COLUMNS =
  "id, user_id, name, type, image_url, created_at, updated_at";

function toCatalogItem(row: UserCatalogItem): CatalogItem {
  return {
    id: row.id,
    name: row.name,
    type: row.type as CatalogItemType,
    imageUrl: row.image_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listCatalogItemsForUser(
  userId: string,
): Promise<CatalogItem[]> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("user_catalog_items")
    .select(CATALOG_ITEM_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(error, "catalogItemService.listCatalogItemsForUser");
    throw new AppError("Unable to load your catalog.", "INTERNAL", 500);
  }

  return (data ?? []).map(toCatalogItem);
}

export async function getCatalogItemById(
  userId: string,
  itemId: string,
): Promise<CatalogItem | null> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("user_catalog_items")
    .select(CATALOG_ITEM_COLUMNS)
    .eq("user_id", userId)
    .eq("id", itemId)
    .maybeSingle();

  if (error) {
    logServerError(error, "catalogItemService.getCatalogItemById");
    throw new AppError("Unable to load catalog item.", "INTERNAL", 500);
  }

  return data ? toCatalogItem(data) : null;
}

export async function createCatalogItem(
  userId: string,
  input: CreateCatalogItemInput,
): Promise<CatalogItem> {
  const parsed = createCatalogItemInputSchema.parse(input);
  const itemId = randomUUID();
  const buffer = Buffer.from(await parsed.file.arrayBuffer());
  const { publicUrl } = await uploadCatalogItemImage(userId, itemId, buffer, {
    contentType: parsed.file.type || "image/jpeg",
  });

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("user_catalog_items")
    .insert({
      id: itemId,
      user_id: userId,
      name: parsed.name,
      type: parsed.type,
      image_url: publicUrl,
    })
    .select(CATALOG_ITEM_COLUMNS)
    .single();

  if (error) {
    const storagePath = getGenerationStoragePath(publicUrl);
    if (storagePath) {
      await removeGenerationObjects([storagePath]);
    }
    logServerError(error, "catalogItemService.createCatalogItem");
    throw new AppError("Unable to add catalog item.", "INTERNAL", 500);
  }

  return toCatalogItem(data);
}

export async function updateCatalogItem(
  userId: string,
  input: UpdateCatalogItemInput,
): Promise<CatalogItem> {
  const parsed = updateCatalogItemInputSchema.parse(input);
  const existing = await getCatalogItemById(userId, parsed.id);

  if (!existing) {
    throw AppError.notFound("Catalog item not found.");
  }

  let imageUrl = existing.imageUrl;
  let previousStoragePath: string | null = null;

  if (parsed.file) {
    previousStoragePath = getGenerationStoragePath(existing.imageUrl);
    const buffer = Buffer.from(await parsed.file.arrayBuffer());
    const uploaded = await uploadCatalogItemImage(userId, parsed.id, buffer, {
      contentType: parsed.file.type || "image/jpeg",
    });
    imageUrl = uploaded.publicUrl;
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("user_catalog_items")
    .update({
      name: parsed.name,
      type: parsed.type,
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.id)
    .eq("user_id", userId)
    .select(CATALOG_ITEM_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "catalogItemService.updateCatalogItem");
    throw new AppError("Unable to update catalog item.", "INTERNAL", 500);
  }

  if (
    previousStoragePath &&
    previousStoragePath !== getGenerationStoragePath(imageUrl)
  ) {
    await removeGenerationObjects([previousStoragePath]);
  }

  return toCatalogItem(data);
}

export async function deleteCatalogItem(
  userId: string,
  itemId: string,
): Promise<void> {
  const existing = await getCatalogItemById(userId, itemId);

  if (!existing) {
    throw AppError.notFound("Catalog item not found.");
  }

  const storagePath = getGenerationStoragePath(existing.imageUrl);
  if (storagePath) {
    await removeGenerationObjects([storagePath]);
  }

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("user_catalog_items")
    .delete()
    .eq("id", itemId)
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "catalogItemService.deleteCatalogItem");
    throw new AppError("Unable to delete catalog item.", "INTERNAL", 500);
  }
}

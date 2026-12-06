import "server-only";

import { randomUUID } from "node:crypto";
import type { CatalogItemType } from "@/features/catalog/constants";
import type { CatalogItem } from "@/features/catalog/types";
import { AppError, logServerError, toSafeError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  createCatalogItemServiceInputSchema,
  updateCatalogItemServiceInputSchema,
  type CreateCatalogItemServiceInput,
  type UpdateCatalogItemServiceInput,
} from "@/schemas/catalog/catalog-item.schema";
import type { Actor } from "@/services/actors";
import {
  claimCatalogItemOperation,
  fingerprintCatalogItemCreateInput,
  markCatalogItemOperationFailed,
  markCatalogItemOperationSucceeded,
} from "@/services/catalog/catalog-item-operations.service";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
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

async function requireCatalogItem(
  userId: string,
  itemId: string,
): Promise<CatalogItem> {
  const item = await getCatalogItemById(userId, itemId);
  if (!item) {
    throw AppError.notFound("Catalog item not found.");
  }
  return item;
}

export async function createCatalogItem(
  userId: string,
  input: CreateCatalogItemServiceInput,
): Promise<CatalogItem> {
  const parsed = createCatalogItemServiceInputSchema.parse(input);
  const itemId = parsed.id ?? randomUUID();

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("user_catalog_items")
    .insert({
      id: itemId,
      user_id: userId,
      name: parsed.name,
      type: parsed.type,
      image_url: parsed.imageUrl,
    })
    .select(CATALOG_ITEM_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "catalogItemService.createCatalogItem");
    throw new AppError("Unable to add catalog item.", "INTERNAL", 500);
  }

  return toCatalogItem(data);
}

export async function updateCatalogItem(
  userId: string,
  input: UpdateCatalogItemServiceInput,
): Promise<CatalogItem> {
  const parsed = updateCatalogItemServiceInputSchema.parse(input);
  const existing = await requireCatalogItem(userId, parsed.id);

  const imageUrl = parsed.imageUrl ?? existing.imageUrl;
  const previousStoragePath =
    parsed.imageUrl && parsed.imageUrl !== existing.imageUrl
      ? getGenerationStoragePath(existing.imageUrl)
      : null;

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
  const existing = await requireCatalogItem(userId, itemId);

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

export async function listCatalogItemsForActor(
  actor: Actor,
): Promise<CatalogItem[]> {
  return listCatalogItemsForUser(actor.userId);
}

export async function getCatalogItemForActor(
  actor: Actor,
  itemId: string,
): Promise<CatalogItem> {
  return requireCatalogItem(actor.userId, itemId);
}

export async function createCatalogItemForActor(
  actor: Actor,
  rawInput: CreateCatalogItemServiceInput,
  idempotencyKey: string,
): Promise<CatalogItem> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsed = createCatalogItemServiceInputSchema.parse(rawInput);
  const inputFingerprint = fingerprintCatalogItemCreateInput(parsed);
  const claim = await claimCatalogItemOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
  });

  if (claim.kind === "replay") {
    return requireCatalogItem(actor.userId, claim.itemId);
  }

  try {
    const item = await createCatalogItem(actor.userId, parsed);
    await markCatalogItemOperationSucceeded({
      operationId: claim.operation.id,
      itemId: item.id,
    });
    return item;
  } catch (error) {
    const safe = toSafeError(error);
    try {
      await markCatalogItemOperationFailed({
        operationId: claim.operation.id,
        errorCode: safe.code,
        errorMessage: safe.message,
      });
    } catch {
      // Prefer the original create error for the client.
    }
    throw error;
  }
}

export async function updateCatalogItemForActor(
  actor: Actor,
  input: UpdateCatalogItemServiceInput,
): Promise<CatalogItem> {
  return updateCatalogItem(actor.userId, input);
}

export async function deleteCatalogItemForActor(
  actor: Actor,
  itemId: string,
): Promise<void> {
  return deleteCatalogItem(actor.userId, itemId);
}

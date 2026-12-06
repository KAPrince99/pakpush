import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import type { CreateCatalogItemServiceInput } from "@/schemas/catalog/catalog-item.schema";

export type CatalogItemOperationStatus = "pending" | "succeeded" | "failed";

export type CatalogItemOperation = {
  id: string;
  user_id: string;
  idempotency_key: string;
  input_fingerprint: string;
  status: CatalogItemOperationStatus;
  item_id: string | null;
  error_code: string | null;
  error_message: string | null;
  actor_kind: Actor["kind"];
  actor_source: Actor["source"];
  created_at: string;
  updated_at: string;
};

export type ClaimCatalogItemOperationResult =
  | { kind: "replay"; itemId: string }
  | { kind: "run"; operation: CatalogItemOperation };

export function fingerprintCatalogItemCreateInput(
  input: CreateCatalogItemServiceInput,
): string {
  const payload = {
    name: input.name,
    type: input.type,
    imageUrl: input.imageUrl,
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function getCatalogItemOperationByKey(input: {
  userId: string;
  idempotencyKey: string;
}): Promise<CatalogItemOperation | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("catalog_item_operations")
    .select("*")
    .eq("user_id", input.userId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new AppError(
      "Unable to load catalog item operation.",
      "INTERNAL",
      500,
    );
  }

  return (data as CatalogItemOperation | null) ?? null;
}

function assertFingerprintMatch(
  operation: CatalogItemOperation,
  inputFingerprint: string,
) {
  if (operation.input_fingerprint !== inputFingerprint) {
    throw AppError.conflict(
      "This idempotency key was already used with different catalog input.",
    );
  }
}

/**
 * Claim or replay a catalog item create for (user, idempotency key).
 */
export async function claimCatalogItemOperation(input: {
  actor: Actor;
  idempotencyKey: string;
  inputFingerprint: string;
}): Promise<ClaimCatalogItemOperationResult> {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("catalog_item_operations")
    .insert({
      user_id: input.actor.userId,
      idempotency_key: input.idempotencyKey,
      input_fingerprint: input.inputFingerprint,
      status: "pending",
      actor_kind: input.actor.kind,
      actor_source: input.actor.source,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .maybeSingle();

  if (!insertError && inserted) {
    return { kind: "run", operation: inserted as CatalogItemOperation };
  }

  if (insertError && insertError.code !== "23505") {
    throw new AppError(
      "Unable to claim catalog item operation.",
      "INTERNAL",
      500,
    );
  }

  const existing = await getCatalogItemOperationByKey({
    userId: input.actor.userId,
    idempotencyKey: input.idempotencyKey,
  });

  if (!existing) {
    throw new AppError(
      "Unable to claim catalog item operation.",
      "INTERNAL",
      500,
    );
  }

  assertFingerprintMatch(existing, input.inputFingerprint);

  if (existing.status === "succeeded") {
    if (!existing.item_id) {
      throw new AppError(
        "Stored catalog item operation is missing an item.",
        "INTERNAL",
        500,
      );
    }
    return { kind: "replay", itemId: existing.item_id };
  }

  if (existing.status === "pending") {
    throw AppError.conflict(
      "A catalog item create is already in progress for this key. Wait and try again.",
    );
  }

  const { data: reset, error: resetError } = await supabase
    .from("catalog_item_operations")
    .update({
      status: "pending",
      item_id: null,
      error_code: null,
      error_message: null,
      actor_kind: input.actor.kind,
      actor_source: input.actor.source,
      updated_at: now,
    })
    .eq("id", existing.id)
    .eq("status", "failed")
    .select("*")
    .maybeSingle();

  if (resetError) {
    throw new AppError(
      "Unable to retry catalog item operation.",
      "INTERNAL",
      500,
    );
  }

  if (!reset) {
    throw AppError.conflict(
      "A catalog item create is already in progress for this key. Wait and try again.",
    );
  }

  return { kind: "run", operation: reset as CatalogItemOperation };
}

export async function markCatalogItemOperationSucceeded(input: {
  operationId: string;
  itemId: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("catalog_item_operations")
    .update({
      status: "succeeded",
      item_id: input.itemId,
      error_code: null,
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to save catalog item operation.",
      "INTERNAL",
      500,
    );
  }
}

export async function markCatalogItemOperationFailed(input: {
  operationId: string;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("catalog_item_operations")
    .update({
      status: "failed",
      item_id: null,
      error_code: input.errorCode,
      error_message: input.errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to mark catalog item operation failed.",
      "INTERNAL",
      500,
    );
  }
}

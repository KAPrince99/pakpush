import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import type { CreateVirtualTryOnGenerationInput } from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";

export type VirtualTryOnOperationKind = "create" | "retry";
export type VirtualTryOnOperationStatus = "pending" | "succeeded" | "failed";

export type VirtualTryOnOperation = {
  id: string;
  user_id: string;
  idempotency_key: string;
  input_fingerprint: string;
  kind: VirtualTryOnOperationKind;
  status: VirtualTryOnOperationStatus;
  generation_id: string | null;
  error_code: string | null;
  error_message: string | null;
  actor_kind: Actor["kind"];
  actor_source: Actor["source"];
  created_at: string;
  updated_at: string;
};

export type ClaimVirtualTryOnOperationResult =
  | { kind: "replay"; generationId: string }
  | { kind: "run"; operation: VirtualTryOnOperation };

export function fingerprintVirtualTryOnCreateInput(
  input: CreateVirtualTryOnGenerationInput,
): string {
  const payload = {
    kind: "create" as const,
    modelSource: input.modelSource,
    modelRef: input.modelRef,
    modelImageUrl: input.modelImageUrl,
    productSource: input.productSource,
    productRef: input.productRef,
    productImageUrl: input.productImageUrl,
    clothingImageUrl: input.clothingImageUrl ?? null,
    projectName: input.projectName,
    projectId: input.projectId ?? null,
    generationNote: input.generationNote?.trim() || null,
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function fingerprintVirtualTryOnRetryInput(
  generationId: string,
): string {
  return createHash("sha256")
    .update(JSON.stringify({ kind: "retry", generationId }))
    .digest("hex");
}

async function getVirtualTryOnOperationByKey(input: {
  userId: string;
  idempotencyKey: string;
}): Promise<VirtualTryOnOperation | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("virtual_try_on_operations")
    .select("*")
    .eq("user_id", input.userId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new AppError(
      "Unable to load Virtual Try-On operation.",
      "INTERNAL",
      500,
    );
  }

  return (data as VirtualTryOnOperation | null) ?? null;
}

function assertFingerprintMatch(
  operation: VirtualTryOnOperation,
  inputFingerprint: string,
) {
  if (operation.input_fingerprint !== inputFingerprint) {
    throw AppError.conflict(
      "This idempotency key was already used with different Virtual Try-On input.",
    );
  }
}

/**
 * Claim or replay a Virtual Try-On create/retry for (user, idempotency key).
 */
export async function claimVirtualTryOnOperation(input: {
  actor: Actor;
  idempotencyKey: string;
  inputFingerprint: string;
  kind: VirtualTryOnOperationKind;
}): Promise<ClaimVirtualTryOnOperationResult> {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("virtual_try_on_operations")
    .insert({
      user_id: input.actor.userId,
      idempotency_key: input.idempotencyKey,
      input_fingerprint: input.inputFingerprint,
      kind: input.kind,
      status: "pending",
      actor_kind: input.actor.kind,
      actor_source: input.actor.source,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .maybeSingle();

  if (!insertError && inserted) {
    return { kind: "run", operation: inserted as VirtualTryOnOperation };
  }

  if (insertError && insertError.code !== "23505") {
    throw new AppError(
      "Unable to claim Virtual Try-On operation.",
      "INTERNAL",
      500,
    );
  }

  const existing = await getVirtualTryOnOperationByKey({
    userId: input.actor.userId,
    idempotencyKey: input.idempotencyKey,
  });

  if (!existing) {
    throw new AppError(
      "Unable to claim Virtual Try-On operation.",
      "INTERNAL",
      500,
    );
  }

  if (existing.kind !== input.kind) {
    throw AppError.conflict(
      "This idempotency key was already used for a different Virtual Try-On operation.",
    );
  }

  assertFingerprintMatch(existing, input.inputFingerprint);

  if (existing.status === "succeeded") {
    if (!existing.generation_id) {
      throw new AppError(
        "Stored Virtual Try-On operation is missing a generation.",
        "INTERNAL",
        500,
      );
    }
    return { kind: "replay", generationId: existing.generation_id };
  }

  if (existing.status === "pending") {
    throw AppError.conflict(
      "A Virtual Try-On request is already in progress for this key. Wait and try again.",
    );
  }

  const { data: reset, error: resetError } = await supabase
    .from("virtual_try_on_operations")
    .update({
      status: "pending",
      generation_id: null,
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
      "Unable to retry Virtual Try-On operation.",
      "INTERNAL",
      500,
    );
  }

  if (!reset) {
    throw AppError.conflict(
      "A Virtual Try-On request is already in progress for this key. Wait and try again.",
    );
  }

  return { kind: "run", operation: reset as VirtualTryOnOperation };
}

export async function markVirtualTryOnOperationSucceeded(input: {
  operationId: string;
  generationId: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("virtual_try_on_operations")
    .update({
      status: "succeeded",
      generation_id: input.generationId,
      error_code: null,
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to save Virtual Try-On operation.",
      "INTERNAL",
      500,
    );
  }
}

export async function markVirtualTryOnOperationFailed(input: {
  operationId: string;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("virtual_try_on_operations")
    .update({
      status: "failed",
      generation_id: null,
      error_code: input.errorCode,
      error_message: input.errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to mark Virtual Try-On operation failed.",
      "INTERNAL",
      500,
    );
  }
}

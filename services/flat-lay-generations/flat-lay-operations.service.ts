import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import type { CreateFlatLayGenerationInput } from "@/schemas/flat-lay/flat-lay-generation.schema";

export type FlatLayOperationKind = "create" | "retry";
export type FlatLayOperationStatus = "pending" | "succeeded" | "failed";

export type FlatLayOperation = {
  id: string;
  user_id: string;
  idempotency_key: string;
  input_fingerprint: string;
  kind: FlatLayOperationKind;
  status: FlatLayOperationStatus;
  generation_id: string | null;
  batch_id: string | null;
  error_code: string | null;
  error_message: string | null;
  actor_kind: Actor["kind"];
  actor_source: Actor["source"];
  created_at: string;
  updated_at: string;
};

export type ClaimFlatLayOperationResult =
  | { kind: "replay"; generationId: string; batchId: string | null }
  | { kind: "run"; operation: FlatLayOperation };

export function fingerprintFlatLayCreateInput(
  input: CreateFlatLayGenerationInput,
): string {
  const payload = {
    kind: "create" as const,
    productImageUrls: input.productImageUrls,
    outputMode: input.outputMode,
    batchId: input.batchId ?? null,
    multiDetection: input.multiDetection ?? null,
    projectName: input.projectName,
    projectId: input.projectId ?? null,
    generationNote: input.generationNote?.trim() || null,
    backgroundPreset: input.backgroundPreset ?? null,
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function fingerprintFlatLayRetryInput(generationId: string): string {
  return createHash("sha256")
    .update(JSON.stringify({ kind: "retry", generationId }))
    .digest("hex");
}

async function getFlatLayOperationByKey(input: {
  userId: string;
  idempotencyKey: string;
}): Promise<FlatLayOperation | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("flat_lay_operations")
    .select("*")
    .eq("user_id", input.userId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new AppError("Unable to load Flat Lay operation.", "INTERNAL", 500);
  }

  return (data as FlatLayOperation | null) ?? null;
}

function assertFingerprintMatch(
  operation: FlatLayOperation,
  inputFingerprint: string,
) {
  if (operation.input_fingerprint !== inputFingerprint) {
    throw AppError.conflict(
      "This idempotency key was already used with different Flat Lay input.",
    );
  }
}

/**
 * Claim or replay a Flat Lay create/retry for (user, idempotency key).
 */
export async function claimFlatLayOperation(input: {
  actor: Actor;
  idempotencyKey: string;
  inputFingerprint: string;
  kind: FlatLayOperationKind;
}): Promise<ClaimFlatLayOperationResult> {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("flat_lay_operations")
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
    return { kind: "run", operation: inserted as FlatLayOperation };
  }

  if (insertError && insertError.code !== "23505") {
    throw new AppError("Unable to claim Flat Lay operation.", "INTERNAL", 500);
  }

  const existing = await getFlatLayOperationByKey({
    userId: input.actor.userId,
    idempotencyKey: input.idempotencyKey,
  });

  if (!existing) {
    throw new AppError("Unable to claim Flat Lay operation.", "INTERNAL", 500);
  }

  if (existing.kind !== input.kind) {
    throw AppError.conflict(
      "This idempotency key was already used for a different Flat Lay operation.",
    );
  }

  assertFingerprintMatch(existing, input.inputFingerprint);

  if (existing.status === "succeeded") {
    if (!existing.generation_id) {
      throw new AppError(
        "Stored Flat Lay operation is missing a generation.",
        "INTERNAL",
        500,
      );
    }
    return {
      kind: "replay",
      generationId: existing.generation_id,
      batchId: existing.batch_id,
    };
  }

  if (existing.status === "pending") {
    throw AppError.conflict(
      "A Flat Lay request is already in progress for this key. Wait and try again.",
    );
  }

  const { data: reset, error: resetError } = await supabase
    .from("flat_lay_operations")
    .update({
      status: "pending",
      generation_id: null,
      batch_id: null,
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
    throw new AppError("Unable to retry Flat Lay operation.", "INTERNAL", 500);
  }

  if (!reset) {
    throw AppError.conflict(
      "A Flat Lay request is already in progress for this key. Wait and try again.",
    );
  }

  return { kind: "run", operation: reset as FlatLayOperation };
}

export async function markFlatLayOperationSucceeded(input: {
  operationId: string;
  generationId: string;
  batchId?: string | null;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("flat_lay_operations")
    .update({
      status: "succeeded",
      generation_id: input.generationId,
      batch_id: input.batchId ?? null,
      error_code: null,
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError("Unable to save Flat Lay operation.", "INTERNAL", 500);
  }
}

export async function markFlatLayOperationFailed(input: {
  operationId: string;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("flat_lay_operations")
    .update({
      status: "failed",
      generation_id: null,
      batch_id: null,
      error_code: input.errorCode,
      error_message: input.errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to mark Flat Lay operation failed.",
      "INTERNAL",
      500,
    );
  }
}

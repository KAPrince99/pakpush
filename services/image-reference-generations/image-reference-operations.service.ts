import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import type { CreateImageReferenceGenerationInput } from "@/schemas/image-reference/image-reference-generation.schema";

export type ImageReferenceOperationKind = "create" | "retry";
export type ImageReferenceOperationStatus = "pending" | "succeeded" | "failed";

export type ImageReferenceOperation = {
  id: string;
  user_id: string;
  idempotency_key: string;
  input_fingerprint: string;
  kind: ImageReferenceOperationKind;
  status: ImageReferenceOperationStatus;
  generation_id: string | null;
  error_code: string | null;
  error_message: string | null;
  actor_kind: Actor["kind"];
  actor_source: Actor["source"];
  created_at: string;
  updated_at: string;
};

export type ClaimImageReferenceOperationResult =
  | { kind: "replay"; generationId: string }
  | { kind: "run"; operation: ImageReferenceOperation };

export function fingerprintImageReferenceCreateInput(
  input: CreateImageReferenceGenerationInput,
): string {
  const payload = {
    kind: "create" as const,
    referenceImageUrl: input.referenceImageUrl,
    modelSource: input.modelSource,
    modelRef: input.modelRef ?? null,
    modelImageUrl: input.modelImageUrl ?? null,
    topFrontUrl: input.topFrontUrl ?? null,
    topBackUrl: input.topBackUrl ?? null,
    bottomFrontUrl: input.bottomFrontUrl ?? null,
    bottomBackUrl: input.bottomBackUrl ?? null,
    projectName: input.projectName,
    projectId: input.projectId ?? null,
    generationNote: input.generationNote?.trim() || null,
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function fingerprintImageReferenceRetryInput(
  generationId: string,
): string {
  return createHash("sha256")
    .update(JSON.stringify({ kind: "retry", generationId }))
    .digest("hex");
}

async function getImageReferenceOperationByKey(input: {
  userId: string;
  idempotencyKey: string;
}): Promise<ImageReferenceOperation | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("image_reference_operations")
    .select("*")
    .eq("user_id", input.userId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new AppError(
      "Unable to load Image Reference operation.",
      "INTERNAL",
      500,
    );
  }

  return (data as ImageReferenceOperation | null) ?? null;
}

function assertFingerprintMatch(
  operation: ImageReferenceOperation,
  inputFingerprint: string,
) {
  if (operation.input_fingerprint !== inputFingerprint) {
    throw AppError.conflict(
      "This idempotency key was already used with different Image Reference input.",
    );
  }
}

/**
 * Claim or replay an Image Reference create/retry for (user, idempotency key).
 */
export async function claimImageReferenceOperation(input: {
  actor: Actor;
  idempotencyKey: string;
  inputFingerprint: string;
  kind: ImageReferenceOperationKind;
}): Promise<ClaimImageReferenceOperationResult> {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("image_reference_operations")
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
    return { kind: "run", operation: inserted as ImageReferenceOperation };
  }

  if (insertError && insertError.code !== "23505") {
    throw new AppError(
      "Unable to claim Image Reference operation.",
      "INTERNAL",
      500,
    );
  }

  const existing = await getImageReferenceOperationByKey({
    userId: input.actor.userId,
    idempotencyKey: input.idempotencyKey,
  });

  if (!existing) {
    throw new AppError(
      "Unable to claim Image Reference operation.",
      "INTERNAL",
      500,
    );
  }

  if (existing.kind !== input.kind) {
    throw AppError.conflict(
      "This idempotency key was already used for a different Image Reference operation.",
    );
  }

  assertFingerprintMatch(existing, input.inputFingerprint);

  if (existing.status === "succeeded") {
    if (!existing.generation_id) {
      throw new AppError(
        "Stored Image Reference operation is missing a generation.",
        "INTERNAL",
        500,
      );
    }
    return { kind: "replay", generationId: existing.generation_id };
  }

  if (existing.status === "pending") {
    throw AppError.conflict(
      "An Image Reference request is already in progress for this key. Wait and try again.",
    );
  }

  const { data: reset, error: resetError } = await supabase
    .from("image_reference_operations")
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
      "Unable to retry Image Reference operation.",
      "INTERNAL",
      500,
    );
  }

  if (!reset) {
    throw AppError.conflict(
      "An Image Reference request is already in progress for this key. Wait and try again.",
    );
  }

  return { kind: "run", operation: reset as ImageReferenceOperation };
}

export async function markImageReferenceOperationSucceeded(input: {
  operationId: string;
  generationId: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("image_reference_operations")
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
      "Unable to save Image Reference operation.",
      "INTERNAL",
      500,
    );
  }
}

export async function markImageReferenceOperationFailed(input: {
  operationId: string;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("image_reference_operations")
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
      "Unable to mark Image Reference operation failed.",
      "INTERNAL",
      500,
    );
  }
}

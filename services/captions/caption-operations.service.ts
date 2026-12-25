import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import type { GenerateCaptionInput } from "@/schemas/caption/generate-caption.schema";

export type CaptionOperationStatus = "pending" | "succeeded" | "failed";

export type CaptionOperation = {
  id: string;
  user_id: string;
  idempotency_key: string;
  input_fingerprint: string;
  status: CaptionOperationStatus;
  caption: string | null;
  error_code: string | null;
  error_message: string | null;
  actor_kind: Actor["kind"];
  actor_source: Actor["source"];
  created_at: string;
  updated_at: string;
};

export type ClaimCaptionOperationResult =
  | { kind: "replay"; caption: string }
  | { kind: "run"; operation: CaptionOperation };

export function fingerprintCaptionInput(input: GenerateCaptionInput): string {
  const payload = {
    imageUrls: input.imageUrls,
    platform: input.platform ?? null,
    instructions: input.instructions ?? null,
    existingCaption: input.existingCaption ?? null,
    selectedProducts: input.selectedProducts ?? null,
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function getCaptionOperationByKey(input: {
  userId: string;
  idempotencyKey: string;
}): Promise<CaptionOperation | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("caption_operations")
    .select("*")
    .eq("user_id", input.userId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new AppError(
      "Unable to load caption operation.",
      "INTERNAL",
      500,
    );
  }

  return (data as CaptionOperation | null) ?? null;
}

function assertFingerprintMatch(
  operation: CaptionOperation,
  inputFingerprint: string,
) {
  if (operation.input_fingerprint !== inputFingerprint) {
    throw AppError.conflict(
      "This idempotency key was already used with different caption input.",
    );
  }
}

/**
 * Claim or replay a caption operation for (user, idempotency key).
 * Credits must use operation.id as generationId.
 */
export async function claimCaptionOperation(input: {
  actor: Actor;
  idempotencyKey: string;
  inputFingerprint: string;
}): Promise<ClaimCaptionOperationResult> {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("caption_operations")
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
    return { kind: "run", operation: inserted as CaptionOperation };
  }

  if (insertError && insertError.code !== "23505") {
    throw new AppError(
      "Unable to claim caption operation.",
      "INTERNAL",
      500,
    );
  }

  // Unique violation → existing operation for this key.
  const existing = await getCaptionOperationByKey({
    userId: input.actor.userId,
    idempotencyKey: input.idempotencyKey,
  });

  if (!existing) {
    throw new AppError(
      "Unable to claim caption operation.",
      "INTERNAL",
      500,
    );
  }

  assertFingerprintMatch(existing, input.inputFingerprint);

  if (existing.status === "succeeded") {
    if (!existing.caption?.trim()) {
      throw new AppError(
        "Stored caption operation is missing a caption.",
        "INTERNAL",
        500,
      );
    }
    return { kind: "replay", caption: existing.caption };
  }

  if (existing.status === "pending") {
    throw AppError.conflict(
      "A caption is already generating for this request. Wait and try again.",
    );
  }

  // failed → allow retry with the same key
  const { data: reset, error: resetError } = await supabase
    .from("caption_operations")
    .update({
      status: "pending",
      caption: null,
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
      "Unable to retry caption operation.",
      "INTERNAL",
      500,
    );
  }

  if (!reset) {
    throw AppError.conflict(
      "A caption is already generating for this request. Wait and try again.",
    );
  }

  return { kind: "run", operation: reset as CaptionOperation };
}

export async function markCaptionOperationSucceeded(input: {
  operationId: string;
  caption: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("caption_operations")
    .update({
      status: "succeeded",
      caption: input.caption,
      error_code: null,
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to save caption operation.",
      "INTERNAL",
      500,
    );
  }
}

export async function markCaptionOperationFailed(input: {
  operationId: string;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("caption_operations")
    .update({
      status: "failed",
      caption: null,
      error_code: input.errorCode,
      error_message: input.errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to mark caption operation failed.",
      "INTERNAL",
      500,
    );
  }
}

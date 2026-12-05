import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import type { CreateOnModelGenerationInput } from "@/schemas/on-model/on-model-generation.schema";

export type OnModelOperationKind = "create" | "retry";
export type OnModelOperationStatus = "pending" | "succeeded" | "failed";

export type OnModelOperation = {
  id: string;
  user_id: string;
  idempotency_key: string;
  input_fingerprint: string;
  kind: OnModelOperationKind;
  status: OnModelOperationStatus;
  generation_id: string | null;
  error_code: string | null;
  error_message: string | null;
  actor_kind: Actor["kind"];
  actor_source: Actor["source"];
  created_at: string;
  updated_at: string;
};

export type ClaimOnModelOperationResult =
  | { kind: "replay"; generationId: string }
  | { kind: "run"; operation: OnModelOperation };

export function fingerprintOnModelCreateInput(
  input: CreateOnModelGenerationInput,
): string {
  const payload = {
    kind: "create" as const,
    modelSource: input.modelSource,
    modelRef: input.modelRef,
    modelImageUrl: input.modelImageUrl,
    topFrontUrl: input.topFrontUrl ?? null,
    bottomFrontUrl: input.bottomFrontUrl ?? null,
    topBackUrl: input.topBackUrl ?? null,
    bottomBackUrl: input.bottomBackUrl ?? null,
    projectName: input.projectName,
    projectId: input.projectId ?? null,
    outputChoice: input.outputChoice,
    generationNote: input.generationNote?.trim() || null,
    backgroundPreset: input.backgroundPreset ?? null,
    backgroundSceneId: input.backgroundSceneId ?? null,
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function fingerprintOnModelRetryInput(generationId: string): string {
  return createHash("sha256")
    .update(JSON.stringify({ kind: "retry", generationId }))
    .digest("hex");
}

async function getOnModelOperationByKey(input: {
  userId: string;
  idempotencyKey: string;
}): Promise<OnModelOperation | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("on_model_operations")
    .select("*")
    .eq("user_id", input.userId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new AppError("Unable to load On-Model operation.", "INTERNAL", 500);
  }

  return (data as OnModelOperation | null) ?? null;
}

function assertFingerprintMatch(
  operation: OnModelOperation,
  inputFingerprint: string,
) {
  if (operation.input_fingerprint !== inputFingerprint) {
    throw AppError.conflict(
      "This idempotency key was already used with different On-Model input.",
    );
  }
}

/**
 * Claim or replay an On-Model create/retry for (user, idempotency key).
 */
export async function claimOnModelOperation(input: {
  actor: Actor;
  idempotencyKey: string;
  inputFingerprint: string;
  kind: OnModelOperationKind;
}): Promise<ClaimOnModelOperationResult> {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("on_model_operations")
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
    return { kind: "run", operation: inserted as OnModelOperation };
  }

  if (insertError && insertError.code !== "23505") {
    throw new AppError("Unable to claim On-Model operation.", "INTERNAL", 500);
  }

  const existing = await getOnModelOperationByKey({
    userId: input.actor.userId,
    idempotencyKey: input.idempotencyKey,
  });

  if (!existing) {
    throw new AppError("Unable to claim On-Model operation.", "INTERNAL", 500);
  }

  if (existing.kind !== input.kind) {
    throw AppError.conflict(
      "This idempotency key was already used for a different On-Model operation.",
    );
  }

  assertFingerprintMatch(existing, input.inputFingerprint);

  if (existing.status === "succeeded") {
    if (!existing.generation_id) {
      throw new AppError(
        "Stored On-Model operation is missing a generation.",
        "INTERNAL",
        500,
      );
    }
    return { kind: "replay", generationId: existing.generation_id };
  }

  if (existing.status === "pending") {
    throw AppError.conflict(
      "An On-Model request is already in progress for this key. Wait and try again.",
    );
  }

  const { data: reset, error: resetError } = await supabase
    .from("on_model_operations")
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
    throw new AppError("Unable to retry On-Model operation.", "INTERNAL", 500);
  }

  if (!reset) {
    throw AppError.conflict(
      "An On-Model request is already in progress for this key. Wait and try again.",
    );
  }

  return { kind: "run", operation: reset as OnModelOperation };
}

export async function markOnModelOperationSucceeded(input: {
  operationId: string;
  generationId: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("on_model_operations")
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
    throw new AppError("Unable to save On-Model operation.", "INTERNAL", 500);
  }
}

export async function markOnModelOperationFailed(input: {
  operationId: string;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("on_model_operations")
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
      "Unable to mark On-Model operation failed.",
      "INTERNAL",
      500,
    );
  }
}

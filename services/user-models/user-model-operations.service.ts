import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import {
  slugifyModelName,
  type AddUserModelFromGenerationInput,
} from "@/schemas/user-models/user-model.schema";

export type UserModelOperationStatus = "pending" | "succeeded" | "failed";

export type UserModelOperation = {
  id: string;
  user_id: string;
  idempotency_key: string;
  input_fingerprint: string;
  status: UserModelOperationStatus;
  model_id: string | null;
  error_code: string | null;
  error_message: string | null;
  actor_kind: Actor["kind"];
  actor_source: Actor["source"];
  created_at: string;
  updated_at: string;
};

export type ClaimUserModelOperationResult =
  | { kind: "replay"; modelId: string }
  | { kind: "run"; operation: UserModelOperation };

export function fingerprintUserModelFromGenerationInput(
  input: AddUserModelFromGenerationInput,
): string {
  const name = input.name.trim();
  const payload = {
    modelGenerationId: input.modelGenerationId,
    name,
    slug: slugifyModelName(name),
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function getUserModelOperationByKey(input: {
  userId: string;
  idempotencyKey: string;
}): Promise<UserModelOperation | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("user_model_operations")
    .select("*")
    .eq("user_id", input.userId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new AppError(
      "Unable to load user model operation.",
      "INTERNAL",
      500,
    );
  }

  return (data as UserModelOperation | null) ?? null;
}

function assertFingerprintMatch(
  operation: UserModelOperation,
  inputFingerprint: string,
) {
  if (operation.input_fingerprint !== inputFingerprint) {
    throw AppError.conflict(
      "This idempotency key was already used with different model input.",
    );
  }
}

/**
 * Claim or replay a save-from-generation for (user, idempotency key).
 */
export async function claimUserModelOperation(input: {
  actor: Actor;
  idempotencyKey: string;
  inputFingerprint: string;
}): Promise<ClaimUserModelOperationResult> {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("user_model_operations")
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
    return { kind: "run", operation: inserted as UserModelOperation };
  }

  if (insertError && insertError.code !== "23505") {
    throw new AppError(
      "Unable to claim user model operation.",
      "INTERNAL",
      500,
    );
  }

  const existing = await getUserModelOperationByKey({
    userId: input.actor.userId,
    idempotencyKey: input.idempotencyKey,
  });

  if (!existing) {
    throw new AppError(
      "Unable to claim user model operation.",
      "INTERNAL",
      500,
    );
  }

  assertFingerprintMatch(existing, input.inputFingerprint);

  if (existing.status === "succeeded") {
    if (!existing.model_id) {
      throw new AppError(
        "Stored user model operation is missing a model.",
        "INTERNAL",
        500,
      );
    }
    return { kind: "replay", modelId: existing.model_id };
  }

  if (existing.status === "pending") {
    throw AppError.conflict(
      "A save-as-model request is already in progress for this key. Wait and try again.",
    );
  }

  const { data: reset, error: resetError } = await supabase
    .from("user_model_operations")
    .update({
      status: "pending",
      model_id: null,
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
      "Unable to retry user model operation.",
      "INTERNAL",
      500,
    );
  }

  if (!reset) {
    throw AppError.conflict(
      "A save-as-model request is already in progress for this key. Wait and try again.",
    );
  }

  return { kind: "run", operation: reset as UserModelOperation };
}

export async function markUserModelOperationSucceeded(input: {
  operationId: string;
  modelId: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("user_model_operations")
    .update({
      status: "succeeded",
      model_id: input.modelId,
      error_code: null,
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to save user model operation.",
      "INTERNAL",
      500,
    );
  }
}

export async function markUserModelOperationFailed(input: {
  operationId: string;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("user_model_operations")
    .update({
      status: "failed",
      model_id: null,
      error_code: input.errorCode,
      error_message: input.errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.operationId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to mark user model operation failed.",
      "INTERNAL",
      500,
    );
  }
}

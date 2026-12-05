import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import type { PublishPreparedBufferPostsInput } from "@/schemas/buffer/prepared-content.schema";
import type { Json } from "@/types/database";

export type BufferPublishRequestKind = "publish" | "cancel";
export type BufferPublishRequestStatus = "pending" | "succeeded" | "failed";

export type BufferPublishRequest = {
  id: string;
  user_id: string;
  idempotency_key: string;
  kind: BufferPublishRequestKind;
  input_fingerprint: string;
  status: BufferPublishRequestStatus;
  result_json: Json | null;
  error_code: string | null;
  error_message: string | null;
  actor_kind: Actor["kind"];
  actor_source: Actor["source"];
  created_at: string;
  updated_at: string;
};

export type ClaimBufferPublishRequestResult =
  | { kind: "replay"; result: Json }
  | { kind: "run"; request: BufferPublishRequest };

export type CancelBufferPublishResult = {
  attemptId: string;
  channelId: string;
};

export function fingerprintPreparedPublishInput(
  input: PublishPreparedBufferPostsInput,
): string {
  const payload = {
    kind: "publish" as const,
    posts: input.posts.map((post) => ({
      channelId: post.channelId,
      imageUrls: post.imageUrls,
      caption: post.caption,
      format: post.format,
      mode: post.mode,
      scheduledAt:
        post.mode === "schedule" && post.scheduledAt
          ? new Date(post.scheduledAt).toISOString()
          : null,
    })),
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function fingerprintCancelPublishInput(attemptId: string): string {
  const payload = { kind: "cancel" as const, attemptId };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function getRequestByKey(input: {
  userId: string;
  idempotencyKey: string;
}): Promise<BufferPublishRequest | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_publish_requests")
    .select("*")
    .eq("user_id", input.userId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new AppError("Unable to load publish request.", "INTERNAL", 500);
  }

  return (data as BufferPublishRequest | null) ?? null;
}

function assertFingerprintMatch(
  request: BufferPublishRequest,
  inputFingerprint: string,
) {
  if (request.input_fingerprint !== inputFingerprint) {
    throw AppError.conflict(
      "This idempotency key was already used with different publish input.",
    );
  }
}

export async function claimBufferPublishRequest(input: {
  actor: Actor;
  idempotencyKey: string;
  kind: BufferPublishRequestKind;
  inputFingerprint: string;
}): Promise<ClaimBufferPublishRequestResult> {
  const key = input.idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("buffer_publish_requests")
    .insert({
      user_id: input.actor.userId,
      idempotency_key: key,
      kind: input.kind,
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
    return { kind: "run", request: inserted as BufferPublishRequest };
  }

  if (insertError && insertError.code !== "23505") {
    throw new AppError("Unable to claim publish request.", "INTERNAL", 500);
  }

  const existing = await getRequestByKey({
    userId: input.actor.userId,
    idempotencyKey: key,
  });

  if (!existing) {
    throw new AppError("Unable to claim publish request.", "INTERNAL", 500);
  }

  if (existing.kind !== input.kind) {
    throw AppError.conflict(
      "This idempotency key was already used for a different Buffer action.",
    );
  }

  assertFingerprintMatch(existing, input.inputFingerprint);

  if (existing.status === "succeeded") {
    if (existing.result_json == null) {
      throw new AppError(
        "Stored publish request is missing a result.",
        "INTERNAL",
        500,
      );
    }
    return { kind: "replay", result: existing.result_json };
  }

  if (existing.status === "pending") {
    throw AppError.conflict(
      "That Buffer request is already in progress. Wait and try again.",
    );
  }

  const { data: reset, error: resetError } = await supabase
    .from("buffer_publish_requests")
    .update({
      status: "pending",
      result_json: null,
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
    throw new AppError("Unable to retry publish request.", "INTERNAL", 500);
  }

  if (!reset) {
    throw AppError.conflict(
      "That Buffer request is already in progress. Wait and try again.",
    );
  }

  return { kind: "run", request: reset as BufferPublishRequest };
}

export async function markBufferPublishRequestSucceeded(input: {
  requestId: string;
  result: Json;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("buffer_publish_requests")
    .update({
      status: "succeeded",
      result_json: input.result,
      error_code: null,
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.requestId)
    .eq("status", "pending");

  if (error) {
    throw new AppError("Unable to save publish request.", "INTERNAL", 500);
  }
}

export async function markBufferPublishRequestFailed(input: {
  requestId: string;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("buffer_publish_requests")
    .update({
      status: "failed",
      result_json: null,
      error_code: input.errorCode,
      error_message: input.errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.requestId)
    .eq("status", "pending");

  if (error) {
    throw new AppError(
      "Unable to mark publish request failed.",
      "INTERNAL",
      500,
    );
  }
}


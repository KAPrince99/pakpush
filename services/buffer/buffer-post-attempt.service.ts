import "server-only";

import { AppError, logServerError } from "@/lib/errors";
import {
  resolveBufferQueue,
  type BufferQueueResolution,
  type StoredBufferPostAttempt,
} from "@/lib/buffer/post-guard";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const ATTEMPT_COLUMNS = "buffer_post_id, due_at";

function toStoredAttempt(row: {
  buffer_post_id: string | null;
  due_at: string | null;
}): StoredBufferPostAttempt {
  return {
    bufferPostId: row.buffer_post_id,
    dueAt: row.due_at,
  };
}

export async function readBufferPostAttempt(
  userId: string,
  attemptId: string,
): Promise<StoredBufferPostAttempt | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("buffer_post_attempts")
    .select(ATTEMPT_COLUMNS)
    .eq("user_id", userId)
    .eq("attempt_id", attemptId)
    .maybeSingle();

  if (error) {
    logServerError(error, "bufferPostAttempt.read");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  return data ? toStoredAttempt(data) : null;
}

export async function insertBufferPostAttempt(
  userId: string,
  attemptId: string,
): Promise<BufferQueueResolution> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase.from("buffer_post_attempts").insert({
    user_id: userId,
    attempt_id: attemptId,
  });

  if (!error) {
    return { type: "create" };
  }

  if (error.code !== "23505") {
    logServerError(error, "bufferPostAttempt.insert");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }

  const existing = await readBufferPostAttempt(userId, attemptId);
  const resolution = resolveBufferQueue({
    channelId: "",
    channelIds: [],
    existing,
  });

  if (resolution.type === "replay" || resolution.type === "pending") {
    return resolution;
  }

  throw new AppError("Unable to save that post.", "INTERNAL", 500);
}

export async function completeBufferPostAttempt(
  userId: string,
  attemptId: string,
  post: { id: string; dueAt: string | null },
) {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("buffer_post_attempts")
    .update({
      buffer_post_id: post.id,
      due_at: post.dueAt,
    })
    .eq("user_id", userId)
    .eq("attempt_id", attemptId);

  if (error) {
    logServerError(error, "bufferPostAttempt.complete");
    throw new AppError("Unable to save that post.", "INTERNAL", 500);
  }
}

export async function releaseBufferPostAttempt(userId: string, attemptId: string) {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("buffer_post_attempts")
    .delete()
    .eq("user_id", userId)
    .eq("attempt_id", attemptId);

  if (error) {
    logServerError(error, "bufferPostAttempt.release");
  }
}

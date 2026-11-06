"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { AppError } from "@/lib/errors";
import { publishBufferPostInputSchema } from "@/schemas/buffer/buffer.schema";
import { publishPreparedBufferPostsInputSchema } from "@/schemas/buffer/prepared-content.schema";
import { requireCurrentUser } from "@/services/users";
import {
  publishPreparedBufferPosts,
  saveBufferPublish,
  sendPendingBufferPublish,
  type PreparedBufferPublishResult,
  type SavedBufferPublish,
} from "@/services/buffer";

export async function publishBufferPostAction(
  input: unknown,
): Promise<ActionResult<SavedBufferPublish>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    const parsed = publishBufferPostInputSchema.safeParse(input);

    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Check the post and try again.",
      );
    }

    const saved = await saveBufferPublish(user.id, parsed.data);
    return sendPendingBufferPublish(user.id, saved.id);
  }, "publishBufferPostAction");
}

export async function publishPreparedBufferPostsAction(
  input: unknown,
): Promise<ActionResult<PreparedBufferPublishResult>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    const parsed = publishPreparedBufferPostsInputSchema.safeParse(input);

    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Check the post and try again.",
      );
    }

    return publishPreparedBufferPosts(user.id, parsed.data);
  }, "publishPreparedBufferPostsAction");
}

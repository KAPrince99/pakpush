"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { AppError } from "@/lib/errors";
import { publishBufferPostInputSchema } from "@/schemas/buffer/buffer.schema";
import { requireCurrentUser } from "@/services/users";
import {
  saveBufferPublishAgain,
  sendPendingBufferPublish,
  type SavedBufferPublish,
} from "@/services/buffer";

export async function postBufferPublishAgainAction(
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

    const saved = await saveBufferPublishAgain(user.id, parsed.data);
    return sendPendingBufferPublish(user.id, saved.id);
  }, "postBufferPublishAgainAction");
}

"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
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
    const saved = await saveBufferPublishAgain(user.id, input);
    return sendPendingBufferPublish(user.id, saved.id);
  }, "postBufferPublishAgainAction");
}

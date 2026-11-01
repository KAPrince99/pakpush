"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { requireCurrentUser } from "@/services/users";
import {
  saveBufferPublish,
  sendPendingBufferPublish,
  type SavedBufferPublish,
} from "@/services/buffer";

export async function publishBufferPostAction(
  input: unknown,
): Promise<ActionResult<SavedBufferPublish>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    const saved = await saveBufferPublish(user.id, input);
    return sendPendingBufferPublish(user.id, saved.id);
  }, "publishBufferPostAction");
}

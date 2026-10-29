"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { queueBufferPost } from "@/services/buffer";
import { requireCurrentUser } from "@/services/users";

export async function queueBufferPostAction(input: {
  caption: string;
  channelId: string;
  imageUrl: string;
  mode: "queue" | "schedule";
  scheduledAt?: string;
  attemptId: string;
}): Promise<ActionResult<{ id: string; dueAt: string | null }>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    return queueBufferPost(user.id, input);
  }, "queueBufferPostAction");
}

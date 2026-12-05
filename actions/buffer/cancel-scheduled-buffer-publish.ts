"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { AppError } from "@/lib/errors";
import { createUiActor } from "@/services/actors";
import { cancelScheduledBufferPublishForActor } from "@/services/buffer";
import { requireCurrentUser } from "@/services/users";
import { z } from "zod";

const attemptIdSchema = z.string().uuid();

export async function cancelScheduledBufferPublishAction(
  attemptId: unknown,
  idempotencyKey?: string,
): Promise<ActionResult<{ attemptId: string; channelId: string }>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    const parsed = attemptIdSchema.safeParse(attemptId);

    if (!parsed.success) {
      throw AppError.validation("That post is no longer available.");
    }

    return cancelScheduledBufferPublishForActor(
      createUiActor(user.id),
      parsed.data,
      idempotencyKey?.trim() || crypto.randomUUID(),
    );
  }, "cancelScheduledBufferPublishAction");
}

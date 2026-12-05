"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { AppError } from "@/lib/errors";
import { createUiActor } from "@/services/actors";
import { removeSucceededBufferPublishForActor } from "@/services/buffer";
import { requireCurrentUser } from "@/services/users";
import { z } from "zod";

const attemptIdSchema = z.string().uuid();

export async function removeBufferPublishFromMediaPostsAction(
  attemptId: unknown,
): Promise<ActionResult<{ attemptId: string; channelId: string }>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    const parsed = attemptIdSchema.safeParse(attemptId);

    if (!parsed.success) {
      throw AppError.validation("That post is no longer available.");
    }

    return removeSucceededBufferPublishForActor(
      createUiActor(user.id),
      parsed.data,
    );
  }, "removeBufferPublishFromMediaPostsAction");
}

"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { listSucceededBufferPublishes } from "@/services/buffer";
import { requireCurrentUser } from "@/services/users";
import type { SucceededBufferPublishesPage } from "@/types/buffer-publish-history";

export async function listSucceededBufferPublishesAction(input?: {
  channelId?: string | null;
  offset?: number;
  limit?: number;
}): Promise<ActionResult<SucceededBufferPublishesPage>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    return listSucceededBufferPublishes(user.id, {
      channelId: input?.channelId,
      offset: input?.offset,
      limit: input?.limit,
    });
  }, "listSucceededBufferPublishesAction");
}

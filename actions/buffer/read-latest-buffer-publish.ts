"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { requireCurrentUser } from "@/services/users";
import {
  readLatestBufferPublish,
  type LatestBufferPublish,
} from "@/services/buffer";

export async function readLatestBufferPublishAction(
  imageUrls: string[],
): Promise<ActionResult<LatestBufferPublish | null>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    return readLatestBufferPublish(user.id, imageUrls);
  }, "readLatestBufferPublishAction");
}

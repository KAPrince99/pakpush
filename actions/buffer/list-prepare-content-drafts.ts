"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";
import { listPrepareContentDrafts } from "@/services/buffer/prepare-content-draft.service";
import { requireCurrentUser } from "@/services/users";

export async function listPrepareContentDraftsAction(): Promise<
  ActionResult<PrepareContentDraft[]>
> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    return listPrepareContentDrafts(user.id);
  }, "listPrepareContentDraftsAction");
}

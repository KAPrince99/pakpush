"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { AppError } from "@/lib/errors";
import { deletePrepareContentDraft } from "@/services/buffer/prepare-content-draft.service";
import { requireCurrentUser } from "@/services/users";
import { z } from "zod";

const draftIdSchema = z.string().uuid();

export async function deletePrepareContentDraftAction(
  draftId: unknown,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    const parsed = draftIdSchema.safeParse(draftId);

    if (!parsed.success) {
      throw AppError.validation("That draft is no longer available.");
    }

    await deletePrepareContentDraft(user.id, parsed.data);
    return { id: parsed.data };
  }, "deletePrepareContentDraftAction");
}

"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { AppError } from "@/lib/errors";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";
import { readPrepareContentDraft } from "@/services/buffer/prepare-content-draft.service";
import { requireCurrentUser } from "@/services/users";
import { z } from "zod";

const draftIdSchema = z.string().uuid();

export async function readPrepareContentDraftAction(
  draftId: unknown,
): Promise<ActionResult<PrepareContentDraft>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    const parsed = draftIdSchema.safeParse(draftId);

    if (!parsed.success) {
      throw AppError.validation("That draft is no longer available.");
    }

    return readPrepareContentDraft(user.id, parsed.data);
  }, "readPrepareContentDraftAction");
}

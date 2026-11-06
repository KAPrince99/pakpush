"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { AppError } from "@/lib/errors";
import {
  savePrepareContentDraftInputSchema,
  type PrepareContentDraft,
} from "@/schemas/buffer/prepare-content-draft.schema";
import { savePrepareContentDraft } from "@/services/buffer/prepare-content-draft.service";
import { requireCurrentUser } from "@/services/users";

export async function savePrepareContentDraftAction(
  input: unknown,
): Promise<ActionResult<PrepareContentDraft>> {
  return runAction(async () => {
    const user = await requireCurrentUser();
    const parsed = savePrepareContentDraftInputSchema.safeParse(input);

    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Check the draft and try again.",
      );
    }

    return savePrepareContentDraft(user.id, parsed.data);
  }, "savePrepareContentDraftAction");
}

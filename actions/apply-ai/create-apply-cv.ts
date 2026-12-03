"use server";

import { runAction } from "@/lib/actions/run-action";
import { generateTailoredCv } from "@/lib/ai/apply-ai";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError } from "@/lib/errors";
import { applyJobFormSchema, type ApplyJobFormValues } from "@/schemas/apply-ai/job.schema";
import { renderApplyCvPdf } from "@/lib/pdf/apply-ai/render-cv-pdf";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";
import { getApplyProfileForUser, saveApplyCvForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function createApplyCvAction(
  input: ApplyJobFormValues,
): Promise<ActionResult<ApplyCvPdfResult>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = applyJobFormSchema.safeParse(input);

    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Enter the job details.",
      );
    }

    const { resume } = await getApplyProfileForUser(user.id, {
      fullName: user.full_name,
      email: user.email,
    });

    if (!resume) {
      throw AppError.validation(
        "Save your resume first. ApplyAI only rewrites what you put there.",
      );
    }

    const file = await renderApplyCvPdf(
      await generateTailoredCv(
        resume,
        parsed.data,
        createAiObservabilityContext(user.id, crypto.randomUUID()),
      ),
    );

    return saveApplyCvForUser(user.id, file);
  }, "createApplyCvAction");
}

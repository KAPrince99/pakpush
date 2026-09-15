"use server";

import { runAction } from "@/lib/actions/run-action";
import { tightenBaseResume } from "@/lib/ai/apply-ai/tighten-base-resume";
import { AppError } from "@/lib/errors";
import { renderApplyCvPdf } from "@/lib/pdf/apply-ai/render-cv-pdf";
import {
  applyResumeFormSchema,
  resumeFromFormValues,
  type ApplyResume,
  type ApplyResumeFormValues,
} from "@/schemas/apply-ai/profile.schema";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";
import { saveApplyProfileForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export type ApplyProfilePdfResult = ApplyCvPdfResult & {
  resume: ApplyResume;
};

export async function downloadApplyProfilePdfAction(
  input: ApplyResumeFormValues,
): Promise<ActionResult<ApplyProfilePdfResult>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = applyResumeFormSchema.safeParse(input);

    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Save your resume details first.",
      );
    }

    const resume = await saveApplyProfileForUser(
      user.id,
      tightenBaseResume(resumeFromFormValues(parsed.data)),
    );

    return {
      ...(await renderApplyCvPdf({
        ...resume,
        jobTitle: "",
        company: "",
      })),
      resume,
    };
  }, "downloadApplyProfilePdfAction");
}

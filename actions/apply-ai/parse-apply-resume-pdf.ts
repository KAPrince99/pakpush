"use server";

import { runAction } from "@/lib/actions/run-action";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError } from "@/lib/errors";
import {
  extractResumeFormValuesFromText,
  extractResumePdfText,
  isPdfHeader,
} from "@/lib/ai/apply-ai";
import { applyResumePdfSchema } from "@/schemas/apply-ai/resume-pdf.schema";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export async function parseApplyResumePdfAction(
  file: File,
): Promise<ActionResult<ApplyResumeFormValues>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedFile = applyResumePdfSchema.safeParse(file);

    if (!parsedFile.success) {
      throw AppError.validation(
        parsedFile.error.issues[0]?.message ?? "Upload a PDF resume.",
      );
    }

    const bytes = new Uint8Array(await parsedFile.data.arrayBuffer());

    if (!isPdfHeader(bytes)) {
      throw AppError.validation("Upload a PDF resume.");
    }

    const text = await extractResumePdfText(bytes);

    return extractResumeFormValuesFromText(
      text,
      {
        fullName: user.full_name,
        email: user.email,
      },
      createAiObservabilityContext(user.id, crypto.randomUUID()),
    );
  }, "parseApplyResumePdfAction");
}

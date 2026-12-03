import "server-only";

import { zodResponseFormat } from "openai/helpers/zod";
import { AppError, logServerError } from "@/lib/errors";
import {
  APPLY_AI_TEXT_MODEL,
  getApplyAiOpenAIClient,
} from "@/lib/ai/apply-ai/client";
import { EXTRACT_RESUME_SYSTEM_PROMPT } from "@/lib/ai/apply-ai/prompts/extract-resume";
import {
  aiObservabilityOptions,
  type AiObservabilityContext,
} from "@/lib/ai/posthog-openai";
import {
  applyResumeExtractionSchema,
  formValuesFromExtraction,
} from "@/schemas/apply-ai/resume-pdf.schema";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";
import type { ApplyProfileDefaults } from "@/types/apply-ai";

export async function extractResumeFormValuesFromText(
  resumeText: string,
  defaults: ApplyProfileDefaults,
  observability: AiObservabilityContext,
): Promise<ApplyResumeFormValues> {
  const client = getApplyAiOpenAIClient();

  try {
    const completion = await client.chat.completions.parse({
      model: APPLY_AI_TEXT_MODEL,
      temperature: 0,
      messages: [
        { role: "system", content: EXTRACT_RESUME_SYSTEM_PROMPT },
        { role: "user", content: resumeText },
      ],
      response_format: zodResponseFormat(
        applyResumeExtractionSchema,
        "resume",
      ),
      ...aiObservabilityOptions(observability),
    });

    const message = completion.choices[0]?.message;

    if (message?.refusal || !message?.parsed) {
      throw AppError.validation(
        "Unable to read that resume. Try another PDF.",
      );
    }

    return formValuesFromExtraction(message.parsed, defaults);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logServerError(error, "extractResumeFormValuesFromText");
    throw AppError.validation("Unable to read that resume. Try another PDF.");
  }
}

import "server-only";

import { zodResponseFormat } from "openai/helpers/zod";
import { AppError, logServerError } from "@/lib/errors";
import {
  APPLY_AI_TEXT_MODEL,
  getApplyAiOpenAIClient,
} from "@/lib/ai/apply-ai/client";
import { groundTailoredCv } from "@/lib/ai/apply-ai/ground-cv";
import { TAILOR_CV_SYSTEM_PROMPT } from "@/lib/ai/apply-ai/prompts/tailor-cv";
import {
  aiObservabilityOptions,
  type AiObservabilityContext,
} from "@/lib/ai/posthog-openai";
import type { ApplyJobFormValues } from "@/schemas/apply-ai/job.schema";
import type { ApplyResume } from "@/schemas/apply-ai/profile.schema";
import {
  applyTailoredCvDraftSchema,
  type ApplyTailoredCv,
} from "@/schemas/apply-ai/tailored-cv.schema";

function buildUserMessage(resume: ApplyResume, job: ApplyJobFormValues) {
  return [
    "JOB",
    JSON.stringify({
      title: job.title,
      company: job.company,
      description: job.description,
    }),
    "",
    "SOURCE_RESUME",
    JSON.stringify(resume),
  ].join("\n");
}

export async function generateTailoredCv(
  resume: ApplyResume,
  job: ApplyJobFormValues,
  observability: AiObservabilityContext,
): Promise<ApplyTailoredCv> {
  const client = getApplyAiOpenAIClient();

  try {
    const completion = await client.chat.completions.parse({
      model: APPLY_AI_TEXT_MODEL,
      temperature: 0,
      messages: [
        { role: "system", content: TAILOR_CV_SYSTEM_PROMPT },
        { role: "user", content: buildUserMessage(resume, job) },
      ],
      response_format: zodResponseFormat(
        applyTailoredCvDraftSchema,
        "tailored_cv",
      ),
      ...aiObservabilityOptions(observability),
    });

    const message = completion.choices[0]?.message;

    if (message?.refusal || !message?.parsed) {
      throw AppError.validation(
        "Unable to tailor a CV for that job. Try again.",
      );
    }

    return groundTailoredCv(message.parsed, resume, job);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logServerError(error, "generateTailoredCv");
    throw AppError.validation(
      "Unable to tailor a CV for that job. Try again.",
    );
  }
}

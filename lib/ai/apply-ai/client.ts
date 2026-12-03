import "server-only";

import { createOpenAIClient } from "@/lib/ai/posthog-openai";
import { serverEnv } from "@/lib/env/server";
import { AppError } from "@/lib/errors";

const OPENAI_TIMEOUT_MS = 2 * 60 * 1000;

export const APPLY_AI_TEXT_MODEL = "gpt-4o-mini";
export const APPLY_AI_EXTRACT_MODEL = APPLY_AI_TEXT_MODEL;

export function getApplyAiOpenAIClient() {
  if (!serverEnv.OPENAI_API_KEY) {
    throw new AppError(
      "ApplyAI is not configured. Add an OpenAI API key.",
      "INTERNAL",
      500,
    );
  }

  return createOpenAIClient({
    apiKey: serverEnv.OPENAI_API_KEY,
    timeout: OPENAI_TIMEOUT_MS,
  });
}

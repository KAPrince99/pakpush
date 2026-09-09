import "server-only";

import OpenAI from "openai";
import { serverEnv } from "@/lib/env/server";
import { AppError } from "@/lib/errors";

export const APPLY_AI_TEXT_MODEL =
  process.env.APPLY_AI_MODEL?.trim() || "gpt-4o-mini";

const OPENAI_TIMEOUT_MS = 2 * 60 * 1000;

export function getApplyAiOpenAIClient() {
  if (!serverEnv.OPENAI_API_KEY) {
    throw new AppError(
      "Job analysis is not configured. Add an OpenAI API key.",
      "INTERNAL",
      500,
    );
  }

  return new OpenAI({
    apiKey: serverEnv.OPENAI_API_KEY,
    timeout: OPENAI_TIMEOUT_MS,
    maxRetries: 1,
  });
}

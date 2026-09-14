import "server-only";

import OpenAI from "openai";
import { serverEnv } from "@/lib/env/server";
import { AppError } from "@/lib/errors";

const OPENAI_TIMEOUT_MS = 2 * 60 * 1000;

export const APPLY_AI_EXTRACT_MODEL = "gpt-4o-mini";

export function getApplyAiOpenAIClient() {
  if (!serverEnv.OPENAI_API_KEY) {
    throw new AppError(
      "Resume upload is not configured. Add an OpenAI API key.",
      "INTERNAL",
      500,
    );
  }

  return new OpenAI({
    apiKey: serverEnv.OPENAI_API_KEY,
    timeout: OPENAI_TIMEOUT_MS,
  });
}

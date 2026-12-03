import "server-only";

import { createOpenAIClient } from "@/lib/ai/posthog-openai";
import { serverEnv } from "@/lib/env/server";
import { AppError } from "@/lib/errors";

const OPENAI_TIMEOUT_MS = 2 * 60 * 1000;

/** Vision-capable caption model (Flat Lay V1). */
export const CAPTION_VISION_MODEL = "gpt-4o-mini";

export function getCaptionOpenAIClient() {
  if (!serverEnv.OPENAI_API_KEY) {
    throw new AppError(
      "Caption generation is not configured. Add an OpenAI API key.",
      "INTERNAL",
      500,
    );
  }

  return createOpenAIClient({
    apiKey: serverEnv.OPENAI_API_KEY,
    timeout: OPENAI_TIMEOUT_MS,
  });
}

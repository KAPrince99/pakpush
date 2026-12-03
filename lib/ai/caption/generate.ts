import "server-only";

import type { ChatCompletionContentPart } from "openai/resources/chat/completions";
import {
  CAPTION_VISION_MODEL,
  getCaptionOpenAIClient,
} from "@/lib/ai/caption/client";
import {
  buildGenerateCaptionUserText,
  captionSystemPromptForStudio,
} from "@/lib/ai/caption/prompts";
import type { CaptionProductContext } from "@/lib/ai/caption/types";
import {
  aiObservabilityOptions,
  type AiObservabilityContext,
} from "@/lib/ai/posthog-openai";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";
import { AppError, logServerError } from "@/lib/errors";

function normalizeCaption(raw: string) {
  const trimmed = raw
    .trim()
    .replace(/^["'“”]+/, "")
    .replace(/["'“”]+$/, "")
    .trim();

  if (!trimmed) {
    throw AppError.validation("Unable to generate a caption. Try again.");
  }

  return trimmed.slice(0, BUFFER_CAPTION_MAX_LENGTH);
}

export async function generateProductCaption(
  context: CaptionProductContext,
  observability: AiObservabilityContext,
): Promise<string> {
  if (context.productImageUrls.length === 0) {
    throw AppError.validation("Select at least one image.");
  }

  const client = getCaptionOpenAIClient();
  const systemPrompt = captionSystemPromptForStudio(context.studio);
  const userContent: ChatCompletionContentPart[] = [
    { type: "text", text: buildGenerateCaptionUserText(context) },
    ...context.productImageUrls.map(
      (url): ChatCompletionContentPart => ({
        type: "image_url",
        image_url: { url },
      }),
    ),
  ];

  try {
    const completion = await client.chat.completions.create({
      model: CAPTION_VISION_MODEL,
      temperature: 0.7,
      max_tokens: 400,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      ...aiObservabilityOptions(observability),
    });

    const text = completion.choices[0]?.message?.content;
    if (!text) {
      throw AppError.validation("Unable to generate a caption. Try again.");
    }

    return normalizeCaption(text);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logServerError(error, "generateProductCaption");
    throw AppError.validation("Unable to generate a caption. Try again.");
  }
}

import "server-only";

import {
  MODEL_GENERATION_STYLE_REFERENCE_URL,
} from "@/features/model-generation/constants";
import { buildStudioPortraitPrompt } from "@/features/model-generation/prompt";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import {
  getModelGenerationById,
  markModelGenerationCompleted,
  markModelGenerationFailed,
  markModelGenerationProcessing,
  resolveModelGenerationSourceUrls,
} from "@/services/model-generations/model-generation.service";
import { uploadGenerationOutput } from "@/services/storage";
import type { ModelGeneration } from "@/types/model-generation";

export async function processLiveModelGeneration(
  generationId: string,
): Promise<ModelGeneration> {
  try {
    const generation = await getModelGenerationById(generationId);

    if (!generation) {
      throw AppError.notFound("Model generation not found.");
    }

    const observability = createAiObservabilityContext(
      generation.user_id,
      generation.id,
    );

    await markModelGenerationProcessing(generation.id);

    const sourceUrls = resolveModelGenerationSourceUrls(generation);
    const [styleReferenceImage, ...sourceImages] = await Promise.all([
      resolveImageInput(MODEL_GENERATION_STYLE_REFERENCE_URL, "style.png"),
      ...sourceUrls.map((url, index) =>
        resolveImageInput(url, `identity-${index + 1}.png`),
      ),
    ]);

    const prompt = buildStudioPortraitPrompt(
      sourceImages.length,
      generation.user_prompt,
    );
    const provider = getImageGenerationProvider();
    const result = await provider.generateStudioPortrait({
      styleReferenceImage,
      sourceImages,
      prompt,
      observability,
    });

    const { publicUrl } = await uploadGenerationOutput(
      generation.user_id,
      generation.id,
      result.imageBuffer,
      { contentType: result.contentType },
    );

    return markModelGenerationCompleted(generation.id, publicUrl);
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "Model generation failed unexpectedly.";

    logServerError(
      error,
      "liveModelGenerationService.processLiveModelGeneration",
    );

    return markModelGenerationFailed(generationId, message);
  }
}

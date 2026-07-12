import "server-only";

import { buildStudioPortraitPrompt } from "@/features/model-generation/prompt";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import {
  getModelGenerationById,
  markModelGenerationCompleted,
  markModelGenerationFailed,
  markModelGenerationProcessing,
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

    await markModelGenerationProcessing(generation.id);

    const sourceImage = await resolveImageInput(
      generation.source_image_url,
      "source.png",
    );
    const prompt = buildStudioPortraitPrompt();
    const provider = getImageGenerationProvider();
    const result = await provider.generateStudioPortrait({
      sourceImage,
      prompt,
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

    logServerError(error, "liveModelGenerationService.processLiveModelGeneration");

    return markModelGenerationFailed(generationId, message);
  }
}

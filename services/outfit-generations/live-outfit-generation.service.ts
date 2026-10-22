import "server-only";

import { buildOutfitReferenceRequestFromGeneration } from "@/features/outfit-reference/prompt";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import {
  getOutfitGenerationById,
  markOutfitGenerationCompleted,
  markOutfitGenerationFailed,
  markOutfitGenerationGenerating,
  markOutfitGenerationSaving,
} from "@/services/outfit-generations/outfit-generation.service";
import { uploadGenerationOutput } from "@/services/storage";
import type { ImageInput } from "@/lib/ai/image-generation/types";
import type {
  OutfitGeneration,
  OutfitGenerationErrorCode,
} from "@/types/outfit-generation";

const SAVE_ATTEMPTS = 3;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function failMessage(error: unknown, fallback: string) {
  return error instanceof AppError ? error.message : fallback;
}

const OUTFIT_IMAGE_OPTIONS = {
  maxEdge: 1280,
  format: "jpeg" as const,
  jpegQuality: 82,
};

async function saveGeneratedImage(
  generation: OutfitGeneration,
  image: { imageBuffer: Buffer; contentType: string },
): Promise<OutfitGeneration> {
  await markOutfitGenerationSaving(generation.id);

  let lastError: unknown;

  for (let attempt = 1; attempt <= SAVE_ATTEMPTS; attempt++) {
    try {
      const { publicUrl } = await uploadGenerationOutput(
        generation.user_id,
        generation.id,
        image.imageBuffer,
        { contentType: image.contentType },
      );

      try {
        return await markOutfitGenerationCompleted(generation.id, publicUrl);
      } catch (error) {
        logServerError(
          error,
          "liveOutfitGenerationService.saveGeneratedImage.complete",
        );
        return markOutfitGenerationFailed(
          generation.id,
          failMessage(error, "Unable to save the generated photo."),
          "save",
          publicUrl,
        );
      }
    } catch (error) {
      lastError = error;
      logServerError(
        error,
        `liveOutfitGenerationService.saveGeneratedImage.retry (attempt ${attempt}/${SAVE_ATTEMPTS})`,
      );

      if (attempt < SAVE_ATTEMPTS) {
        await wait(500 * attempt);
      }
    }
  }

  return markOutfitGenerationFailed(
    generation.id,
    failMessage(lastError, "Unable to save the generated photo."),
    "save",
  );
}

async function failJob(
  generationId: string,
  error: unknown,
  errorCode: OutfitGenerationErrorCode,
  fallback: string,
  context: string,
): Promise<OutfitGeneration> {
  logServerError(error, context);

  return markOutfitGenerationFailed(
    generationId,
    failMessage(error, fallback),
    errorCode,
  );
}

export async function processLiveOutfitGeneration(
  generationId: string,
): Promise<OutfitGeneration> {
  const generation = await getOutfitGenerationById(generationId);

  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }

  try {
    await markOutfitGenerationGenerating(generation.id);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "validation",
      "A reference photo and a confirmed top or bottom are required.",
      "liveOutfitGenerationService.markGenerating",
    );
  }

  let request: ReturnType<typeof buildOutfitReferenceRequestFromGeneration>;

  try {
    request = buildOutfitReferenceRequestFromGeneration(generation);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "prompt",
      "Unable to build the outfit prompt.",
      "liveOutfitGenerationService.buildPrompt",
    );
  }

  let resolvedImages: ImageInput[];

  try {
    resolvedImages = await Promise.all(
      request.images.map((image) =>
        resolveImageInput(image.url, image.filename, OUTFIT_IMAGE_OPTIONS),
      ),
    );
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "network",
      "Unable to load the uploaded photos.",
      "liveOutfitGenerationService.resolveImages",
    );
  }

  try {
    const provider = getImageGenerationProvider();
    const result = await provider.generateOutfitReference({
      images: resolvedImages,
      prompt: request.prompt,
    });

    return saveGeneratedImage(generation, result);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "provider",
      "Unable to generate image.",
      "liveOutfitGenerationService.generateOutfitReference",
    );
  }
}

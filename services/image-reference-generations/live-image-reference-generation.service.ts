import "server-only";

import { buildImageReferenceRequestFromGeneration } from "@/lib/ai/image-reference/prompts";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import { getImageReferenceGenerationById } from "@/services/image-reference-generations/image-reference-generation-read.service";
import {
  markImageReferenceGenerationCompleted,
  markImageReferenceGenerationFailed,
  markImageReferenceGenerationGenerating,
  markImageReferenceGenerationSaving,
} from "@/services/image-reference-generations/image-reference-generation-write.service";
import { uploadGenerationOutput } from "@/services/storage";
import type { ImageInput } from "@/lib/ai/image-generation/types";
import type {
  ImageReferenceGeneration,
  ImageReferenceGenerationErrorCode,
} from "@/types/image-reference-generation";

const SAVE_ATTEMPTS = 3;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function failMessage(error: unknown, fallback: string) {
  return error instanceof AppError ? error.message : fallback;
}

const IMAGE_REFERENCE_IMAGE_OPTIONS = {
  maxEdge: 1280,
  format: "jpeg" as const,
  jpegQuality: 82,
};

async function saveGeneratedImage(
  generation: ImageReferenceGeneration,
  image: { imageBuffer: Buffer; contentType: string },
): Promise<ImageReferenceGeneration> {
  await markImageReferenceGenerationSaving(generation.id);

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
        return await markImageReferenceGenerationCompleted(generation.id, publicUrl);
      } catch (error) {
        logServerError(
          error,
          "liveImageReferenceGenerationService.saveGeneratedImage.complete",
        );
        return markImageReferenceGenerationFailed(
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
        `liveImageReferenceGenerationService.saveGeneratedImage.retry (attempt ${attempt}/${SAVE_ATTEMPTS})`,
      );

      if (attempt < SAVE_ATTEMPTS) {
        await wait(500 * attempt);
      }
    }
  }

  return markImageReferenceGenerationFailed(
    generation.id,
    failMessage(lastError, "Unable to save the generated photo."),
    "save",
  );
}

async function failJob(
  generationId: string,
  error: unknown,
  errorCode: ImageReferenceGenerationErrorCode,
  fallback: string,
  context: string,
): Promise<ImageReferenceGeneration> {
  logServerError(error, context);

  return markImageReferenceGenerationFailed(
    generationId,
    failMessage(error, fallback),
    errorCode,
  );
}

export async function processLiveImageReferenceGeneration(
  generationId: string,
): Promise<ImageReferenceGeneration> {
  const generation = await getImageReferenceGenerationById(generationId);

  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }

  const observability = createAiObservabilityContext(
    generation.user_id,
    generation.id,
  );

  try {
    await markImageReferenceGenerationGenerating(generation.id);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "validation",
      "A reference photo and a confirmed top or bottom are required.",
      "liveImageReferenceGenerationService.markGenerating",
    );
  }

  let request: ReturnType<typeof buildImageReferenceRequestFromGeneration>;

  try {
    request = buildImageReferenceRequestFromGeneration(generation);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "prompt",
      "Unable to build the image reference prompt.",
      "liveImageReferenceGenerationService.buildPrompt",
    );
  }

  let resolvedImages: ImageInput[];

  try {
    resolvedImages = await Promise.all(
      request.images.map((image) =>
        resolveImageInput(image.url, image.filename, IMAGE_REFERENCE_IMAGE_OPTIONS),
      ),
    );
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "network",
      "Unable to load the uploaded photos.",
      "liveImageReferenceGenerationService.resolveImages",
    );
  }

  try {
    const provider = getImageGenerationProvider();
    const result = await provider.generateImageReference({
      images: resolvedImages,
      prompt: request.prompt,
      observability,
    });

    return saveGeneratedImage(generation, result);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "provider",
      "Unable to generate image.",
      "liveImageReferenceGenerationService.generateImageReference",
    );
  }
}

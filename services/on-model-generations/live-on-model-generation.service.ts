import "server-only";

import { buildOnModelRequestFromGeneration } from "@/features/on-model/prompt";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import {
  getOnModelGenerationById,
  markOnModelGenerationCompleted,
  markOnModelGenerationFailed,
  markOnModelGenerationGenerating,
  markOnModelGenerationSaving,
} from "@/services/on-model-generations/on-model-generation.service";
import { uploadGenerationOutput } from "@/services/storage";
import type { ImageInput } from "@/lib/ai/image-generation/types";
import type {
  OnModelGeneration,
  OnModelGenerationErrorCode,
} from "@/types/on-model-generation";

const SAVE_ATTEMPTS = 3;

const ON_MODEL_IMAGE_OPTIONS = {
  maxEdge: 1280,
  format: "jpeg" as const,
  jpegQuality: 82,
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function failMessage(error: unknown, fallback: string) {
  return error instanceof AppError ? error.message : fallback;
}

async function saveGeneratedImage(
  generation: OnModelGeneration,
  image: { imageBuffer: Buffer; contentType: string },
): Promise<OnModelGeneration> {
  await markOnModelGenerationSaving(generation.id);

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
        return await markOnModelGenerationCompleted(generation.id, publicUrl);
      } catch (error) {
        logServerError(error, "liveOnModelGenerationService.saveGeneratedImage.complete");
        return markOnModelGenerationFailed(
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
        `liveOnModelGenerationService.saveGeneratedImage.retry (attempt ${attempt}/${SAVE_ATTEMPTS})`,
      );

      if (attempt < SAVE_ATTEMPTS) {
        await wait(500 * attempt);
      }
    }
  }

  return markOnModelGenerationFailed(
    generation.id,
    failMessage(lastError, "Unable to save the generated photo."),
    "save",
  );
}

async function failJob(
  generationId: string,
  error: unknown,
  errorCode: OnModelGenerationErrorCode,
  fallback: string,
  context: string,
): Promise<OnModelGeneration> {
  logServerError(error, context);

  return markOnModelGenerationFailed(
    generationId,
    failMessage(error, fallback),
    errorCode,
  );
}

export async function processLiveOnModelGeneration(
  generationId: string,
): Promise<OnModelGeneration> {
  const generation = await getOnModelGenerationById(generationId);

  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }

  try {
    await markOnModelGenerationGenerating(generation.id);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "validation",
      "A model, a top front, and a bottom front are required.",
      "liveOnModelGenerationService.markGenerating",
    );
  }

  let request: ReturnType<typeof buildOnModelRequestFromGeneration>;

  try {
    request = buildOnModelRequestFromGeneration(generation);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "prompt",
      "Unable to build the on-model prompt.",
      "liveOnModelGenerationService.buildPrompt",
    );
  }

  let resolvedImages: ImageInput[];

  try {
    resolvedImages = await Promise.all(
      request.images.map((image) =>
        resolveImageInput(image.url, image.filename, ON_MODEL_IMAGE_OPTIONS),
      ),
    );
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "network",
      "Unable to load the uploaded photos.",
      "liveOnModelGenerationService.resolveImages",
    );
  }

  try {
    const provider = getImageGenerationProvider();
    const result = await provider.generateOnModel({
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
      "liveOnModelGenerationService.generateOnModel",
    );
  }
}

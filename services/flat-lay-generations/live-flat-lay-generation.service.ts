import "server-only";

import { buildFlatLayRequestFromGeneration } from "@/lib/ai/flat-lay/prompts";
import { detectFlatLayProduct } from "@/lib/ai/flat-lay/detect-product";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import type { ImageInput } from "@/lib/ai/image-generation/types";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import {
  getFlatLayGenerationById,
  markFlatLayGenerationCompleted,
  markFlatLayGenerationDetecting,
  markFlatLayGenerationFailed,
  markFlatLayGenerationGenerating,
  markFlatLayGenerationSaving,
  saveFlatLayGenerationDetection,
} from "@/services/flat-lay-generations/flat-lay-generation-write.service";
import { uploadGenerationOutput } from "@/services/storage";
import type {
  FlatLayGeneration,
  FlatLayGenerationErrorCode,
} from "@/types/flat-lay-generation";

const SAVE_ATTEMPTS = 3;

const FLAT_LAY_IMAGE_OPTIONS = {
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
  generation: FlatLayGeneration,
  image: { imageBuffer: Buffer; contentType: string },
): Promise<FlatLayGeneration> {
  await markFlatLayGenerationSaving(generation.id);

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
        return await markFlatLayGenerationCompleted(generation.id, publicUrl);
      } catch (error) {
        logServerError(
          error,
          "liveFlatLayGenerationService.saveGeneratedImage.complete",
        );
        return markFlatLayGenerationFailed(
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
        `liveFlatLayGenerationService.saveGeneratedImage.retry (attempt ${attempt}/${SAVE_ATTEMPTS})`,
      );

      if (attempt < SAVE_ATTEMPTS) {
        await wait(500 * attempt);
      }
    }
  }

  return markFlatLayGenerationFailed(
    generation.id,
    failMessage(lastError, "Unable to save the generated photo."),
    "save",
  );
}

async function failJob(
  generationId: string,
  error: unknown,
  errorCode: FlatLayGenerationErrorCode,
  fallback: string,
  context: string,
): Promise<FlatLayGeneration> {
  logServerError(error, context);

  return markFlatLayGenerationFailed(
    generationId,
    failMessage(error, fallback),
    errorCode,
  );
}

export async function processLiveFlatLayGeneration(
  generationId: string,
): Promise<FlatLayGeneration> {
  let generation = await getFlatLayGenerationById(generationId);

  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }

  try {
    generation = await markFlatLayGenerationDetecting(generation.id);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "validation",
      "A product image is required.",
      "liveFlatLayGenerationService.markDetecting",
    );
  }

  if (!generation.top_front_url) {
    return failJob(
      generation.id,
      new Error("Missing product image."),
      "validation",
      "A product image is required.",
      "liveFlatLayGenerationService.missingProductImage",
    );
  }

  try {
    const detection = await detectFlatLayProduct(generation.top_front_url);
    generation = await saveFlatLayGenerationDetection(generation.id, detection);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "detection",
      "Unable to identify the product.",
      "liveFlatLayGenerationService.detectProduct",
    );
  }

  try {
    generation = await markFlatLayGenerationGenerating(generation.id);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "validation",
      "A product image is required.",
      "liveFlatLayGenerationService.markGenerating",
    );
  }

  let request: ReturnType<typeof buildFlatLayRequestFromGeneration>;

  try {
    request = buildFlatLayRequestFromGeneration(generation);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "prompt",
      "Unable to build the product photo prompt.",
      "liveFlatLayGenerationService.buildPrompt",
    );
  }

  let resolvedImages: ImageInput[];

  try {
    resolvedImages = await Promise.all(
      request.images.map((image) =>
        resolveImageInput(image.url, image.filename, FLAT_LAY_IMAGE_OPTIONS),
      ),
    );
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "network",
      "Unable to load the uploaded photos.",
      "liveFlatLayGenerationService.resolveImages",
    );
  }

  try {
    const provider = getImageGenerationProvider();
    const result = await provider.generateFlatLay({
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
      "liveFlatLayGenerationService.generateFlatLay",
    );
  }
}

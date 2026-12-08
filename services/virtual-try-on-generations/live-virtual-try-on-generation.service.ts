import "server-only";

import { buildVirtualTryOnPrompt } from "@/features/virtual-try-on/prompt";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError, logServerError } from "@/lib/errors";
import { resolveTryOnImages } from "@/services/generations/image-resolver.service";
import { getVirtualTryOnGenerationById } from "@/services/virtual-try-on-generations/virtual-try-on-generation-read.service";
import {
  markVirtualTryOnGenerationCompleted,
  markVirtualTryOnGenerationFailed,
  markVirtualTryOnGenerationGenerating,
  markVirtualTryOnGenerationSaving,
} from "@/services/virtual-try-on-generations/virtual-try-on-generation-write.service";
import { resolveVirtualTryOnProduct } from "@/services/virtual-try-on-generations/virtual-try-on-product";
import { uploadGenerationOutput } from "@/services/storage";
import type { Product } from "@/features/products/types";
import type {
  VirtualTryOnGeneration,
  VirtualTryOnGenerationErrorCode,
} from "@/types/virtual-try-on-generation";

const SAVE_ATTEMPTS = 3;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function failMessage(error: unknown, fallback: string) {
  return error instanceof AppError ? error.message : fallback;
}

async function saveGeneratedImage(
  generation: VirtualTryOnGeneration,
  image: { imageBuffer: Buffer; contentType: string },
): Promise<VirtualTryOnGeneration> {
  await markVirtualTryOnGenerationSaving(generation.id);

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
        return await markVirtualTryOnGenerationCompleted(
          generation.id,
          publicUrl,
        );
      } catch (error) {
        logServerError(
          error,
          "liveVirtualTryOnGenerationService.saveGeneratedImage.complete",
        );
        return markVirtualTryOnGenerationFailed(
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
        `liveVirtualTryOnGenerationService.saveGeneratedImage.retry (attempt ${attempt}/${SAVE_ATTEMPTS})`,
      );

      if (attempt < SAVE_ATTEMPTS) {
        await wait(500 * attempt);
      }
    }
  }

  return markVirtualTryOnGenerationFailed(
    generation.id,
    failMessage(lastError, "Unable to save the generated photo."),
    "save",
  );
}

async function failJob(
  generationId: string,
  error: unknown,
  errorCode: VirtualTryOnGenerationErrorCode,
  fallback: string,
  context: string,
): Promise<VirtualTryOnGeneration> {
  logServerError(error, context);

  return markVirtualTryOnGenerationFailed(
    generationId,
    failMessage(error, fallback),
    errorCode,
  );
}

export async function processLiveVirtualTryOnGeneration(
  generationId: string,
): Promise<VirtualTryOnGeneration> {
  const generation = await getVirtualTryOnGenerationById(generationId);

  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }

  const observability = createAiObservabilityContext(
    generation.user_id,
    generation.id,
  );

  try {
    await markVirtualTryOnGenerationGenerating(generation.id);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "validation",
      "A photo and glasses are required.",
      "liveVirtualTryOnGenerationService.markGenerating",
    );
  }

  let product: Product;
  let prompt: string;

  try {
    const resolved = resolveVirtualTryOnProduct(generation);
    if (!resolved) {
      throw AppError.validation("Selected glasses were not found.");
    }
    product = resolved;
    prompt = buildVirtualTryOnPrompt(product, generation.generation_note);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "prompt",
      "Unable to build the try-on prompt.",
      "liveVirtualTryOnGenerationService.buildPrompt",
    );
  }

  let images: Awaited<ReturnType<typeof resolveTryOnImages>>;

  try {
    if (!generation.model_image_url) {
      throw AppError.validation("A photo is required.");
    }

    // Exactly two inputs: person photo + glasses packshot (no side/shape/clothing).
    images = await resolveTryOnImages({
      modelImageUrl: generation.model_image_url,
      productImageUrl: product.imageUrl,
    });
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "network",
      "Unable to load the uploaded photos.",
      "liveVirtualTryOnGenerationService.resolveImages",
    );
  }

  try {
    const provider = getImageGenerationProvider();
    const result = await provider.generateTryOn({
      modelImage: images.modelImage,
      productImage: images.productImage,
      prompt,
      observability,
    });

    return saveGeneratedImage(generation, result);
  } catch (error) {
    return failJob(
      generation.id,
      error,
      "provider",
      "Unable to generate image.",
      "liveVirtualTryOnGenerationService.generateTryOn",
    );
  }
}

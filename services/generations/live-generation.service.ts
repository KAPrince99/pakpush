import "server-only";

import { buildTryOnPrompt } from "@/features/generations/prompt";
import { resolveProductForGeneration } from "@/features/products/catalog";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError, logServerError } from "@/lib/errors";
import {
  getGenerationById,
  markGenerationCompleted,
  markGenerationFailed,
  markGenerationProcessing,
} from "@/services/generations/generation.service";
import { resolveTryOnImages } from "@/services/generations/image-resolver.service";
import { uploadGenerationOutput } from "@/services/storage";
import type { Generation } from "@/types/generation";

export async function processLiveGeneration(
  generationId: string,
): Promise<Generation> {
  try {
    const generation = await getGenerationById(generationId);

    if (!generation) {
      throw AppError.notFound("Generation not found.");
    }

    const observability = createAiObservabilityContext(
      generation.user_id,
      generation.id,
    );
    const product = resolveProductForGeneration(generation);

    if (!product) {
      throw AppError.validation("Selected product was not found.");
    }

    await markGenerationProcessing(generation.id);

    const clothingImageUrl = generation.clothing_image_url ?? undefined;
    const prompt = buildTryOnPrompt(product, {
      hasShapeReference: Boolean(product.shapeReferenceImageUrl),
      hasSideAngle: Boolean(product.sideImageUrl),
    });
    const {
      modelImage,
      productImage,
      sideImage,
      clothingImage,
      shapeReferenceImage,
    } = await resolveTryOnImages({
      modelImageUrl: generation.model_image_url,
      productImageUrl: product.imageUrl,
      sideImageUrl: product.sideImageUrl,
      clothingImageUrl,
      shapeReferenceImageUrl: product.shapeReferenceImageUrl,
    });

    const provider = getImageGenerationProvider();
    const result = await provider.generateTryOn({
      modelImage,
      productImage,
      sideImage,
      clothingImage,
      shapeReferenceImage,
      prompt,
      observability,
    });

    const { publicUrl } = await uploadGenerationOutput(
      generation.user_id,
      generation.id,
      result.imageBuffer,
      { contentType: result.contentType },
    );

    return markGenerationCompleted(generation.id, publicUrl);
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "Image generation failed unexpectedly.";

    logServerError(error, "liveGenerationService.processLiveGeneration");

    return markGenerationFailed(generationId, message);
  }
}

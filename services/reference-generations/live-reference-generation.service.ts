import "server-only";

import { buildReferenceTryOnPrompt } from "@/features/reference/prompt";
import { resolveProductForGeneration } from "@/features/products/catalog";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput, isMostlyGrayscale } from "@/services/generations/image-resolver.service";
import {
  getReferenceGenerationById,
  markReferenceGenerationCompleted,
  markReferenceGenerationFailed,
  markReferenceGenerationProcessing,
} from "@/services/reference-generations/reference-generation.service";
import { uploadGenerationOutput } from "@/services/storage";
import type { ReferenceGeneration } from "@/types/reference-generation";

export async function processLiveReferenceGeneration(
  generationId: string,
): Promise<ReferenceGeneration> {
  try {
    const generation = await getReferenceGenerationById(generationId);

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

    await markReferenceGenerationProcessing(generation.id);

    const clothingImageUrl = generation.clothing_image_url ?? undefined;
    const [
      referenceImage,
      modelImage,
      productImage,
      sideImage,
      clothingImage,
      shapeReferenceImage,
    ] = await Promise.all([
        // Keep the locked scene sharp — it is the canvas the model must match.
        resolveImageInput(generation.reference_image_url, "reference.jpg", {
          maxEdge: 2048,
          format: "jpeg",
          jpegQuality: 92,
        }),
        resolveImageInput(generation.model_image_url, "model.jpg", {
          maxEdge: 1536,
          format: "jpeg",
          jpegQuality: 88,
        }),
        // Packshot fidelity: full-bleed PNG, same as try-on.
        resolveImageInput(product.imageUrl, "product.png", {
          maxEdge: 0,
          format: "png",
        }),
        product.sideImageUrl
          ? resolveImageInput(product.sideImageUrl, "product-side.png", {
              maxEdge: 0,
              format: "png",
            })
          : Promise.resolve(undefined),
        clothingImageUrl
          ? resolveImageInput(clothingImageUrl, "clothing.jpg", {
              maxEdge: 1536,
              format: "jpeg",
              jpegQuality: 88,
            })
          : Promise.resolve(undefined),
        product.shapeReferenceImageUrl
          ? resolveImageInput(
              product.shapeReferenceImageUrl,
              "frame-shape-reference.png",
              { maxEdge: 0, format: "png" },
            )
          : Promise.resolve(undefined),
      ]);

    const lockGrayscale = await isMostlyGrayscale(referenceImage.data);
    const prompt = buildReferenceTryOnPrompt(product, generation.user_prompt, {
      hasShapeReference: Boolean(product.shapeReferenceImageUrl),
      hasSideAngle: Boolean(product.sideImageUrl),
      lockGrayscale,
    });

    const provider = getImageGenerationProvider();
    const result = await provider.generateReferenceTryOn({
      referenceImage,
      modelImage,
      productImage,
      sideImage,
      clothingImage,
      shapeReferenceImage,
      lockGrayscale,
      prompt,
      observability,
    });

    const { publicUrl } = await uploadGenerationOutput(
      generation.user_id,
      generation.id,
      result.imageBuffer,
      { contentType: result.contentType },
    );

    return markReferenceGenerationCompleted(generation.id, publicUrl);
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "Image generation failed unexpectedly.";

    logServerError(
      error,
      "liveReferenceGenerationService.processLiveReferenceGeneration",
    );

    return markReferenceGenerationFailed(generationId, message);
  }
}

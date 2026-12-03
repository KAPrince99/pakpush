import "server-only";

import { buildCampaignLensRecolorPrompt, buildCampaignSceneCompositePrompt } from "@/features/campaign/prompt";
import {
  buildCustomProduct,
  getProductById,
  isCustomProduct,
  isCustomProductRef,
} from "@/features/products/catalog";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError, logServerError } from "@/lib/errors";
import { resolveImageInput } from "@/services/generations/image-resolver.service";
import {
  getCampaignGenerationById,
  markCampaignGenerationCompleted,
  markCampaignGenerationFailed,
  markCampaignGenerationProcessing,
} from "@/services/campaign-generations/campaign-generation.service";
import { uploadGenerationOutput } from "@/services/storage";
import type { CampaignGeneration } from "@/types/campaign-generation";

export async function processLiveCampaignGeneration(
  generationId: string,
): Promise<CampaignGeneration> {
  try {
    const generation = await getCampaignGenerationById(generationId);

    if (!generation) {
      throw AppError.notFound("Generation not found.");
    }

    const observability = createAiObservabilityContext(
      generation.user_id,
      generation.id,
    );
    const product = isCustomProductRef(generation.product_ref)
      ? buildCustomProduct(generation.product_image_url)
      : getProductById(generation.product_ref);

    if (!product) {
      throw AppError.validation("Selected product was not found.");
    }

    const custom = isCustomProduct(product);
    const frameImageUrl = custom
      ? generation.product_image_url
      : product.frameImageUrl;

    if (!frameImageUrl) {
      throw AppError.validation(
        custom
          ? "Custom glasses upload is missing."
          : "Selected product has no frame identity packshot configured.",
      );
    }

    await markCampaignGenerationProcessing(generation.id);

    const isOrangeBase = !custom && product.color.toLowerCase() === "orange";
    const sceneCompositePrompt = buildCampaignSceneCompositePrompt(
      product,
      generation.user_prompt,
    );
    const lensRecolorPrompt =
      custom || isOrangeBase
        ? undefined
        : buildCampaignLensRecolorPrompt(product);

    const [referenceImage, frameImage] = await Promise.all([
      resolveImageInput(generation.reference_image_url, "campaign-ref.jpg", {
        maxEdge: 2048,
        format: "jpeg",
        jpegQuality: 92,
      }),
      resolveImageInput(
        frameImageUrl,
        custom ? "custom-product.png" : "frame-top-diagonal.png",
        {
          maxEdge: 0,
          format: "png",
        },
      ),
    ]);

    const provider = getImageGenerationProvider();
    const result = await provider.generateCampaignProductShot({
      frameImage,
      referenceImage,
      lensRecolorPrompt,
      sceneCompositePrompt,
      observability,
    });

    const { publicUrl } = await uploadGenerationOutput(
      generation.user_id,
      generation.id,
      result.imageBuffer,
      { contentType: result.contentType },
    );

    return markCampaignGenerationCompleted(generation.id, publicUrl);
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "Image generation failed unexpectedly.";

    logServerError(
      error,
      "liveCampaignGenerationService.processLiveCampaignGeneration",
    );

    return markCampaignGenerationFailed(generationId, message);
  }
}

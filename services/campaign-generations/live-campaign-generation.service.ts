import "server-only";

import {
  buildCampaignLensRecolorPrompt,
  buildCampaignSceneCompositePrompt,
} from "@/features/campaign/prompt";
import { getProductById } from "@/features/products/catalog";
import { getImageGenerationProvider } from "@/lib/ai/image-generation";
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

    const product = getProductById(generation.product_ref);

    if (!product) {
      throw AppError.validation("Selected product was not found.");
    }

    const frameImageUrl = product.frameImageUrl;

    if (!frameImageUrl) {
      throw AppError.validation(
        "Selected product has no frame identity packshot configured.",
      );
    }

    await markCampaignGenerationProcessing(generation.id);

    const isOrangeBase = product.color.toLowerCase() === "orange";
    const sceneCompositePrompt = buildCampaignSceneCompositePrompt(
      product,
      generation.user_prompt,
    );
    const lensRecolorPrompt = isOrangeBase
      ? undefined
      : buildCampaignLensRecolorPrompt(product);

    const [referenceImage, frameImage] = await Promise.all([
      resolveImageInput(generation.reference_image_url, "campaign-ref.jpg", {
        maxEdge: 2048,
        format: "jpeg",
        jpegQuality: 92,
      }),
      resolveImageInput(frameImageUrl, "frame-top-diagonal.png", {
        maxEdge: 0,
        format: "png",
      }),
    ]);

    const provider = getImageGenerationProvider();
    const result = await provider.generateCampaignProductShot({
      frameImage,
      referenceImage,
      lensRecolorPrompt,
      sceneCompositePrompt,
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

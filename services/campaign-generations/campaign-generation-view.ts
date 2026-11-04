import type {
  CampaignGeneration,
  CampaignGenerationView,
} from "@/types/campaign-generation";

export function toCampaignGenerationView(
  generation: CampaignGeneration,
): CampaignGenerationView {
  return {
    id: generation.id,
    status: generation.status,
    outputUrl: generation.output_url,
    error: generation.error,
    referenceImageUrl: generation.reference_image_url,
    productRef: generation.product_ref,
    productImageUrl: generation.product_image_url,
    productName: generation.product_name,
    userPrompt: generation.user_prompt,
  };
}

import type {
  ReferenceGeneration,
  ReferenceGenerationView,
} from "@/types/reference-generation";

export function toReferenceGenerationView(
  generation: ReferenceGeneration,
): ReferenceGenerationView {
  return {
    id: generation.id,
    status: generation.status,
    outputUrl: generation.output_url,
    error: generation.error,
    referenceImageUrl: generation.reference_image_url,
    productRef: generation.product_ref,
    productImageUrl: generation.product_image_url,
    modelSource: generation.model_source,
    modelRef: generation.model_ref,
    modelImageUrl: generation.model_image_url,
    clothingImageUrl: generation.clothing_image_url,
    userPrompt: generation.user_prompt,
  };
}

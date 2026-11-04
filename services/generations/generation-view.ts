import type { Generation, GenerationView } from "@/types/generation";

export function toGenerationView(generation: Generation): GenerationView {
  return {
    id: generation.id,
    status: generation.status,
    outputUrl: generation.output_url,
    error: generation.error,
    productRef: generation.product_ref,
    productImageUrl: generation.product_image_url,
    modelSource: generation.model_source,
    modelRef: generation.model_ref,
    modelImageUrl: generation.model_image_url,
    clothingImageUrl: generation.clothing_image_url,
  };
}

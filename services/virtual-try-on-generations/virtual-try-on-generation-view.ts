import type {
  VirtualTryOnGeneration,
  VirtualTryOnGenerationView,
} from "@/types/virtual-try-on-generation";

export function toVirtualTryOnGenerationView(
  generation: VirtualTryOnGeneration,
): VirtualTryOnGenerationView {
  return {
    id: generation.id,
    projectId: generation.project_id,
    status: generation.status,
    stage: generation.stage,
    outputUrl: generation.output_url,
    error: generation.error,
    errorCode: generation.error_code,
    modelSource: generation.model_source,
    modelRef: generation.model_ref,
    modelImageUrl: generation.model_image_url,
    productSource: generation.product_source,
    productRef: generation.product_ref,
    productImageUrl: generation.product_image_url,
    clothingImageUrl: generation.clothing_image_url,
  };
}

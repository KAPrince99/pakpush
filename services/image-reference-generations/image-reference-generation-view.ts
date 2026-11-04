import type {
  ImageReferenceGeneration,
  ImageReferenceGenerationView,
} from "@/types/image-reference-generation";

export function toImageReferenceGenerationView(
  generation: ImageReferenceGeneration,
): ImageReferenceGenerationView {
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
    referenceImageUrl: generation.reference_image_url,
    topFrontUrl: generation.top_front_url,
    topBackUrl: generation.top_back_url,
    bottomFrontUrl: generation.bottom_front_url,
    bottomBackUrl: generation.bottom_back_url,
  };
}

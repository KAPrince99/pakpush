import type {
  OnModelGeneration,
  OnModelGenerationView,
} from "@/types/on-model-generation";

export function toOnModelGenerationView(
  generation: OnModelGeneration,
): OnModelGenerationView {
  return {
    id: generation.id,
    projectId: generation.project_id,
    status: generation.status,
    stage: generation.stage,
    outputUrl: generation.output_url,
    outputBackUrl: generation.output_back_url,
    error: generation.error,
    errorCode: generation.error_code,
    outputChoice: generation.output_choice,
    modelSource: generation.model_source,
    modelRef: generation.model_ref,
    modelImageUrl: generation.model_image_url,
    topFrontUrl: generation.top_front_url,
    topBackUrl: generation.top_back_url,
    bottomFrontUrl: generation.bottom_front_url,
    bottomBackUrl: generation.bottom_back_url,
  };
}

import type {
  ModelGeneration,
  ModelGenerationView,
} from "@/types/model-generation";

export function toModelGenerationView(
  generation: ModelGeneration,
): ModelGenerationView {
  return {
    id: generation.id,
    status: generation.status,
    outputUrl: generation.output_url,
    error: generation.error,
    sourceImageUrl: generation.source_image_url,
  };
}

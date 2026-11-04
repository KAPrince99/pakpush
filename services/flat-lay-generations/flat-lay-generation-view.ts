import type {
  FlatLayGeneration,
  FlatLayGenerationView,
} from "@/types/flat-lay-generation";

export function toFlatLayGenerationView(
  generation: FlatLayGeneration,
): FlatLayGenerationView {
  return {
    id: generation.id,
    projectId: generation.project_id,
    status: generation.status,
    stage: generation.stage,
    outputUrl: generation.output_url,
    error: generation.error,
    errorCode: generation.error_code,
    productCategory: generation.product_category,
    productType: generation.product_type,
    topFrontUrl: generation.top_front_url,
    topBackUrl: generation.top_back_url,
    bottomFrontUrl: generation.bottom_front_url,
    bottomBackUrl: generation.bottom_back_url,
  };
}

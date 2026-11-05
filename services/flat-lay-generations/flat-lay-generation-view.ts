import type {
  FlatLayGeneration,
  FlatLayGenerationView,
  FlatLayOutputMode,
} from "@/types/flat-lay-generation";

/** Legacy rows without the column should behave as single. */
export function resolveFlatLayOutputMode(
  generation: Pick<FlatLayGeneration, "output_mode"> | {
    output_mode?: FlatLayOutputMode | null;
  },
): FlatLayOutputMode {
  return generation.output_mode ?? "single";
}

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
    outputMode: resolveFlatLayOutputMode(generation),
    productImageUrls: generation.product_image_urls,
    batchId: generation.batch_id,
  };
}

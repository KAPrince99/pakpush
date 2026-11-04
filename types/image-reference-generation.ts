import type { Database } from "@/types/database";

export type ImageReferenceGeneration =
  Database["public"]["Tables"]["image_reference_generations"]["Row"];
export type ImageReferenceGenerationInsert =
  Database["public"]["Tables"]["image_reference_generations"]["Insert"];
export type ImageReferenceGenerationUpdate =
  Database["public"]["Tables"]["image_reference_generations"]["Update"];

export type ImageReferenceGenerationStage =
  Database["public"]["Enums"]["image_reference_generation_stage"];
export type ImageReferenceGenerationErrorCode =
  Database["public"]["Enums"]["image_reference_generation_error_code"];

export type ImageReferenceGenerationView = {
  id: string;
  projectId: string | null;
  status: ImageReferenceGeneration["status"];
  stage: ImageReferenceGenerationStage;
  outputUrl: string | null;
  error: string | null;
  errorCode: ImageReferenceGenerationErrorCode | null;
  modelSource: ImageReferenceGeneration["model_source"];
  modelRef: string | null;
  modelImageUrl: string | null;
  referenceImageUrl: string | null;
  topFrontUrl: string | null;
  topBackUrl: string | null;
  bottomFrontUrl: string | null;
  bottomBackUrl: string | null;
};

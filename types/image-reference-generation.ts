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

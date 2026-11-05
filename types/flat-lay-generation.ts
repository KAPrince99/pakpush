import type { Database } from "@/types/database";

export type FlatLayGeneration =
  Database["public"]["Tables"]["flat_lay_generations"]["Row"];
export type FlatLayGenerationInsert =
  Database["public"]["Tables"]["flat_lay_generations"]["Insert"];
export type FlatLayGenerationUpdate =
  Database["public"]["Tables"]["flat_lay_generations"]["Update"];

export type FlatLayGenerationStage =
  Database["public"]["Enums"]["flat_lay_generation_stage"];
export type FlatLayGenerationErrorCode =
  Database["public"]["Enums"]["flat_lay_generation_error_code"];
export type FlatLayOutputMode =
  Database["public"]["Enums"]["flat_lay_output_mode"];

export type FlatLayGenerationView = {
  id: string;
  projectId: string | null;
  status: FlatLayGeneration["status"];
  stage: FlatLayGenerationStage;
  outputUrl: string | null;
  error: string | null;
  errorCode: FlatLayGenerationErrorCode | null;
  productCategory: string | null;
  productType: string | null;
  topFrontUrl: string | null;
  topBackUrl: string | null;
  bottomFrontUrl: string | null;
  bottomBackUrl: string | null;
  outputMode: FlatLayOutputMode;
  productImageUrls: string[] | null;
  batchId: string | null;
};

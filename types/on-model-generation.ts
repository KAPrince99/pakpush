import type { Database } from "@/types/database";

export type OnModelGeneration =
  Database["public"]["Tables"]["on_model_generations"]["Row"];
export type OnModelGenerationInsert =
  Database["public"]["Tables"]["on_model_generations"]["Insert"];
export type OnModelGenerationStage =
  Database["public"]["Enums"]["on_model_generation_stage"];
export type OnModelGenerationErrorCode =
  Database["public"]["Enums"]["on_model_generation_error_code"];

export type OnModelGenerationView = {
  id: string;
  projectId: string | null;
  status: OnModelGeneration["status"];
  stage: OnModelGenerationStage;
  outputUrl: string | null;
  outputBackUrl: string | null;
  error: string | null;
  errorCode: OnModelGenerationErrorCode | null;
  outputChoice: OnModelGeneration["output_choice"];
  modelSource: OnModelGeneration["model_source"];
  modelRef: string | null;
  modelImageUrl: string | null;
  topFrontUrl: string | null;
  topBackUrl: string | null;
  bottomFrontUrl: string | null;
  bottomBackUrl: string | null;
};

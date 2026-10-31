import type { Database } from "@/types/database";

export type OnModelGeneration =
  Database["public"]["Tables"]["on_model_generations"]["Row"];
export type OnModelGenerationInsert =
  Database["public"]["Tables"]["on_model_generations"]["Insert"];
export type OnModelGenerationStage =
  Database["public"]["Enums"]["on_model_generation_stage"];
export type OnModelGenerationErrorCode =
  Database["public"]["Enums"]["on_model_generation_error_code"];

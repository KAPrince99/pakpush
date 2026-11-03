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

import type { Database } from "@/types/database";

export type OutfitGeneration =
  Database["public"]["Tables"]["outfit_reference_generations"]["Row"];
export type OutfitGenerationInsert =
  Database["public"]["Tables"]["outfit_reference_generations"]["Insert"];
export type OutfitGenerationUpdate =
  Database["public"]["Tables"]["outfit_reference_generations"]["Update"];

export type OutfitGenerationStage =
  Database["public"]["Enums"]["outfit_generation_stage"];
export type OutfitGenerationErrorCode =
  Database["public"]["Enums"]["outfit_generation_error_code"];

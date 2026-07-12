import type { Database } from "@/types/database";

export type ModelGeneration =
  Database["public"]["Tables"]["model_generations"]["Row"];
export type ModelGenerationInsert =
  Database["public"]["Tables"]["model_generations"]["Insert"];
export type ModelGenerationUpdate =
  Database["public"]["Tables"]["model_generations"]["Update"];

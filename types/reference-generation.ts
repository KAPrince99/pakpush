import type { Database } from "@/types/database";

export type ReferenceGeneration =
  Database["public"]["Tables"]["reference_generations"]["Row"];
export type ReferenceGenerationInsert =
  Database["public"]["Tables"]["reference_generations"]["Insert"];
export type ReferenceGenerationUpdate =
  Database["public"]["Tables"]["reference_generations"]["Update"];

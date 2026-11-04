import type { Database } from "@/types/database";

export type ReferenceGeneration =
  Database["public"]["Tables"]["reference_generations"]["Row"];
export type ReferenceGenerationInsert =
  Database["public"]["Tables"]["reference_generations"]["Insert"];
export type ReferenceGenerationUpdate =
  Database["public"]["Tables"]["reference_generations"]["Update"];

export type ReferenceGenerationView = {
  id: string;
  status: ReferenceGeneration["status"];
  outputUrl: string | null;
  error: string | null;
  referenceImageUrl: string;
  productRef: string;
  productImageUrl: string | null;
  modelSource: ReferenceGeneration["model_source"];
  modelRef: string;
  modelImageUrl: string;
  clothingImageUrl: string | null;
  userPrompt: string | null;
};

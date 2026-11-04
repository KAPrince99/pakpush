import type { Database } from "@/types/database";

export type Generation = Database["public"]["Tables"]["generations"]["Row"];
export type GenerationInsert =
  Database["public"]["Tables"]["generations"]["Insert"];
export type GenerationUpdate =
  Database["public"]["Tables"]["generations"]["Update"];
export type GenerationStatus =
  Database["public"]["Enums"]["generation_status"];
export type ModelSource = Database["public"]["Enums"]["model_source"];

export type GenerationView = {
  id: string;
  status: GenerationStatus;
  outputUrl: string | null;
  error: string | null;
  productRef: string;
  productImageUrl: string | null;
  modelSource: ModelSource;
  modelRef: string;
  modelImageUrl: string;
  clothingImageUrl: string | null;
};

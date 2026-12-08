import type { Database } from "@/types/database";

export type VirtualTryOnGeneration =
  Database["public"]["Tables"]["virtual_try_on_generations"]["Row"];
export type VirtualTryOnGenerationInsert =
  Database["public"]["Tables"]["virtual_try_on_generations"]["Insert"];
export type VirtualTryOnGenerationUpdate =
  Database["public"]["Tables"]["virtual_try_on_generations"]["Update"];

export type VirtualTryOnGenerationStage =
  Database["public"]["Enums"]["virtual_try_on_generation_stage"];
export type VirtualTryOnGenerationErrorCode =
  Database["public"]["Enums"]["virtual_try_on_generation_error_code"];
export type VirtualTryOnProductSource = NonNullable<
  VirtualTryOnGeneration["product_source"]
>;

export type VirtualTryOnGenerationView = {
  id: string;
  projectId: string | null;
  status: VirtualTryOnGeneration["status"];
  stage: VirtualTryOnGenerationStage;
  outputUrl: string | null;
  error: string | null;
  errorCode: VirtualTryOnGenerationErrorCode | null;
  modelSource: VirtualTryOnGeneration["model_source"];
  modelRef: string | null;
  modelImageUrl: string | null;
  productSource: VirtualTryOnGeneration["product_source"];
  productRef: string | null;
  productImageUrl: string | null;
  clothingImageUrl: string | null;
};

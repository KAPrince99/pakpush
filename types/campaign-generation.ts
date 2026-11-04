import type { Database } from "@/types/database";

export type CampaignGeneration =
  Database["public"]["Tables"]["campaign_generations"]["Row"];
export type CampaignGenerationInsert =
  Database["public"]["Tables"]["campaign_generations"]["Insert"];
export type CampaignGenerationUpdate =
  Database["public"]["Tables"]["campaign_generations"]["Update"];

export type CampaignGenerationView = {
  id: string;
  status: CampaignGeneration["status"];
  outputUrl: string | null;
  error: string | null;
  referenceImageUrl: string;
  productRef: string;
  productImageUrl: string;
  productName: string | null;
  userPrompt: string | null;
};

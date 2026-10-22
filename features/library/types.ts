import type { CampaignGeneration } from "@/types/campaign-generation";
import type { Generation } from "@/types/generation";
import type { ModelGeneration } from "@/types/model-generation";
import type { OutfitGeneration } from "@/types/outfit-generation";
import type { ReferenceGeneration } from "@/types/reference-generation";

export type LibraryItemKind =
  | "try-on"
  | "model"
  | "reference"
  | "campaign"
  | "outfit";

export type LibraryTryOnItem = {
  kind: "try-on";
  id: string;
  created_at: string;
  output_url: string;
  generation: Generation;
};

export type LibraryModelItem = {
  kind: "model";
  id: string;
  created_at: string;
  output_url: string;
  source_image_url: string;
  generation: ModelGeneration;
};

export type LibraryReferenceItem = {
  kind: "reference";
  id: string;
  created_at: string;
  output_url: string;
  reference_image_url: string;
  generation: ReferenceGeneration;
};

export type LibraryCampaignItem = {
  kind: "campaign";
  id: string;
  created_at: string;
  output_url: string;
  reference_image_url: string;
  generation: CampaignGeneration;
};

export type LibraryOutfitItem = {
  kind: "outfit";
  id: string;
  created_at: string;
  output_url: string;
  reference_image_url: string;
  generation: OutfitGeneration;
};

export type LibraryItem =
  | LibraryTryOnItem
  | LibraryModelItem
  | LibraryReferenceItem
  | LibraryCampaignItem
  | LibraryOutfitItem;

export type LibraryItemsPage = {
  items: LibraryItem[];
  hasMore: boolean;
};

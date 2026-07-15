import type { Generation } from "@/types/generation";
import type { ModelGeneration } from "@/types/model-generation";
import type { ReferenceGeneration } from "@/types/reference-generation";

export type LibraryItemKind = "try-on" | "model" | "reference";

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

export type LibraryItem =
  | LibraryTryOnItem
  | LibraryModelItem
  | LibraryReferenceItem;

export type LibraryItemsPage = {
  items: LibraryItem[];
  hasMore: boolean;
};

import type { Generation } from "@/types/generation";
import type { ModelGeneration } from "@/types/model-generation";

export type LibraryItemKind = "try-on" | "model";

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

export type LibraryItem = LibraryTryOnItem | LibraryModelItem;

export type LibraryItemsPage = {
  items: LibraryItem[];
  hasMore: boolean;
};

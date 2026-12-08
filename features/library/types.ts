import type { CampaignGenerationView } from "@/types/campaign-generation";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";
import type { GenerationView } from "@/types/generation";
import type { ImageReferenceGenerationView } from "@/types/image-reference-generation";
import type { ModelGenerationView } from "@/types/model-generation";
import type { OnModelGenerationView } from "@/types/on-model-generation";
import type { ReferenceGenerationView } from "@/types/reference-generation";
import type { VirtualTryOnGenerationView } from "@/types/virtual-try-on-generation";
import type { LIBRARY_ITEM_KINDS } from "@/features/library/constants";

export type LibraryItemKind = (typeof LIBRARY_ITEM_KINDS)[number];

export type LibraryTryOnItem = {
  kind: "try-on";
  id: string;
  createdAt: string;
  outputUrl: string;
  /** Legacy-compatible shape; also filled for Virtual Try-On studio rows. */
  generation: GenerationView;
  /** Set when the row lives in virtual_try_on_generations (StudioShell). */
  virtualTryOn?: VirtualTryOnGenerationView;
  /** From projects.name when listed via the projects-first Library path. */
  projectName?: string;
};

export type LibraryModelItem = {
  kind: "model";
  id: string;
  createdAt: string;
  outputUrl: string;
  sourceImageUrl: string;
  generation: ModelGenerationView;
};

export type LibraryReferenceItem = {
  kind: "reference";
  id: string;
  createdAt: string;
  outputUrl: string;
  referenceImageUrl: string;
  generation: ReferenceGenerationView;
};

export type LibraryCampaignItem = {
  kind: "campaign";
  id: string;
  createdAt: string;
  outputUrl: string;
  referenceImageUrl: string;
  generation: CampaignGenerationView;
};

export type LibraryImageReferenceItem = {
  kind: "image-reference";
  id: string;
  createdAt: string;
  outputUrl: string;
  referenceImageUrl: string;
  generation: ImageReferenceGenerationView;
  /** From projects.name when listed via the projects-first Library path. */
  projectName?: string;
};

export type LibraryOnModelItem = {
  kind: "on-model";
  id: string;
  createdAt: string;
  outputUrl: string;
  generation: OnModelGenerationView;
  /** From projects.name when listed via the projects-first Library path. */
  projectName?: string;
};

export type LibraryFlatLayItem = {
  kind: "flat-lay";
  id: string;
  createdAt: string;
  outputUrl: string;
  generation: FlatLayGenerationView;
  /** Sibling count for Separate batches; 1 for single/combined. */
  batchSize: number;
  /** From projects.name when listed via the projects-first Library path. */
  projectName?: string;
};

export type LibraryItem =
  | LibraryTryOnItem
  | LibraryModelItem
  | LibraryReferenceItem
  | LibraryCampaignItem
  | LibraryImageReferenceItem
  | LibraryOnModelItem
  | LibraryFlatLayItem;

export type LibraryItemsPage = {
  items: LibraryItem[];
  hasMore: boolean;
};

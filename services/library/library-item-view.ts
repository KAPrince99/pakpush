import { toCampaignGenerationView } from "@/services/campaign-generations/campaign-generation-view";
import { toFlatLayGenerationView } from "@/services/flat-lay-generations/flat-lay-generation-view";
import { toGenerationView } from "@/services/generations/generation-view";
import { toImageReferenceGenerationView } from "@/services/image-reference-generations/image-reference-generation-view";
import { toModelGenerationView } from "@/services/model-generations/model-generation-view";
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";
import { toReferenceGenerationView } from "@/services/reference-generations/reference-generation-view";
import { toVirtualTryOnGenerationView } from "@/services/virtual-try-on-generations/virtual-try-on-generation-view";
import type { LibraryItem } from "@/features/library/types";
import type { CampaignGeneration } from "@/types/campaign-generation";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";
import type { Generation } from "@/types/generation";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { ModelGeneration } from "@/types/model-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";
import type { ReferenceGeneration } from "@/types/reference-generation";
import type { VirtualTryOnGeneration } from "@/types/virtual-try-on-generation";

export function toLibraryVirtualTryOnItem(
  generation: VirtualTryOnGeneration,
  projectName?: string,
): LibraryItem | null {
  if (
    !generation.output_url ||
    !generation.model_source ||
    !generation.model_ref ||
    !generation.model_image_url ||
    !generation.product_ref
  ) {
    return null;
  }

  return {
    kind: "try-on",
    id: generation.id,
    createdAt: generation.created_at,
    outputUrl: generation.output_url,
    generation: {
      id: generation.id,
      status: generation.status,
      outputUrl: generation.output_url,
      error: generation.error,
      productRef: generation.product_ref,
      productImageUrl: generation.product_image_url,
      modelSource: generation.model_source,
      modelRef: generation.model_ref,
      modelImageUrl: generation.model_image_url,
      clothingImageUrl: generation.clothing_image_url,
    },
    virtualTryOn: toVirtualTryOnGenerationView(generation),
    projectName,
  };
}

export function toLibraryTryOnItem(
  generation: Generation,
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
  }

  return {
    kind: "try-on",
    id: generation.id,
    createdAt: generation.created_at,
    outputUrl: generation.output_url,
    generation: toGenerationView(generation),
  };
}

export function toLibraryModelItem(
  generation: ModelGeneration,
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
  }

  return {
    kind: "model",
    id: generation.id,
    createdAt: generation.created_at,
    outputUrl: generation.output_url,
    sourceImageUrl: generation.source_image_url,
    generation: toModelGenerationView(generation),
  };
}

export function toLibraryReferenceItem(
  generation: ReferenceGeneration,
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
  }

  return {
    kind: "reference",
    id: generation.id,
    createdAt: generation.created_at,
    outputUrl: generation.output_url,
    referenceImageUrl: generation.reference_image_url,
    generation: toReferenceGenerationView(generation),
  };
}

export function toLibraryCampaignItem(
  generation: CampaignGeneration,
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
  }

  return {
    kind: "campaign",
    id: generation.id,
    createdAt: generation.created_at,
    outputUrl: generation.output_url,
    referenceImageUrl: generation.reference_image_url,
    generation: toCampaignGenerationView(generation),
  };
}

export function toLibraryImageReferenceItem(
  generation: ImageReferenceGeneration,
  projectName?: string,
): LibraryItem | null {
  if (!generation.output_url || !generation.reference_image_url) {
    return null;
  }

  return {
    kind: "image-reference",
    id: generation.id,
    createdAt: generation.created_at,
    outputUrl: generation.output_url,
    referenceImageUrl: generation.reference_image_url,
    generation: toImageReferenceGenerationView(generation),
    projectName,
  };
}

export function toLibraryOnModelItem(
  generation: OnModelGeneration,
  projectName?: string,
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
  }

  return {
    kind: "on-model",
    id: generation.id,
    createdAt: generation.created_at,
    outputUrl: generation.output_url,
    generation: toOnModelGenerationView(generation),
    projectName,
  };
}

export function toLibraryFlatLayItem(
  generation: FlatLayGeneration,
  batchSize = 1,
  projectName?: string,
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
  }

  return {
    kind: "flat-lay",
    id: generation.id,
    createdAt: generation.created_at,
    outputUrl: generation.output_url,
    generation: toFlatLayGenerationView(generation),
    batchSize,
    projectName,
  };
}

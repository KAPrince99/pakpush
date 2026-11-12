import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";

export type GarmentSlotCaptionSource = {
  top_front_url?: string | null;
  top_back_url?: string | null;
  bottom_front_url?: string | null;
  bottom_back_url?: string | null;
  generation_note?: string | null;
};

export type GarmentSlotCaptionHints = {
  generationNote?: string;
  /** e.g. "top", "bottom", or "top, bottom" */
  selectedProducts?: string;
};

/** @deprecated Prefer GarmentSlotCaptionHints — same shape. */
export type OnModelCaptionHints = GarmentSlotCaptionHints;

function uniqueNonEmpty(values: Array<string | null | undefined>) {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

function selectedProductsFromGeneration(generation: GarmentSlotCaptionSource) {
  const slots: string[] = [];
  const hasTop = Boolean(
    generation.top_front_url?.trim() || generation.top_back_url?.trim(),
  );
  const hasBottom = Boolean(
    generation.bottom_front_url?.trim() || generation.bottom_back_url?.trim(),
  );

  if (hasTop) {
    slots.push("top");
  }
  if (hasBottom) {
    slots.push("bottom");
  }

  return slots;
}

/** Optional garment-slot hints (top/bottom + note; no category/subtype). */
export function buildGarmentSlotCaptionHints(
  generations: readonly GarmentSlotCaptionSource[],
): GarmentSlotCaptionHints {
  const notes = uniqueNonEmpty(
    generations.map((generation) => generation.generation_note),
  );
  const slots = uniqueNonEmpty(
    generations.flatMap((generation) =>
      selectedProductsFromGeneration(generation),
    ),
  );

  return {
    generationNote: notes.length > 0 ? notes.join(" · ") : undefined,
    selectedProducts: slots.length > 0 ? slots.join(", ") : undefined,
  };
}

/** Optional On-Model stored hints (product slots + note; no category/subtype). */
export function buildOnModelCaptionHints(
  generations: readonly OnModelGeneration[],
): GarmentSlotCaptionHints {
  return buildGarmentSlotCaptionHints(generations);
}

/** Optional Image Reference stored hints (same top/bottom slots as On-Model). */
export function buildImageReferenceCaptionHints(
  generations: readonly ImageReferenceGeneration[],
): GarmentSlotCaptionHints {
  return buildGarmentSlotCaptionHints(generations);
}

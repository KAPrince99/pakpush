import type { FlatLayGenerationStage } from "@/types/flat-lay-generation";

export const FLAT_LAY_LAB_LABEL = "Flat Lay";

export const FLAT_LAY_LAB_DESCRIPTION =
  "Turn your product photos into professional product images.";

export const FLAT_LAY_SESSION_TITLE = "Project Name";

export const FLAT_LAY_DOWNLOAD_FILENAME = "pakpush-flat-lay.jpeg";

export const FLAT_LAY_EMPTY_RESULT_LABEL = "No result yet";

export const FLAT_LAY_SETUP_HELPER =
  "Upload a product photo to generate a studio shot.";

export const FLAT_LAY_POLL_INTERVAL_MS = 1000;

export const DUMMY_FLAT_LAY_GENERATION_DELAY_MS = 800;

export const DUMMY_FLAT_LAY_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export const FLAT_LAY_GENERATION_STAGES = [
  "preparing",
  "detecting",
  "generating",
  "saving",
] as const;

export const FLAT_LAY_GENERATION_ERROR_CODES = [
  "validation",
  "upload",
  "prompt",
  "provider",
  "detection",
  "save",
  "network",
] as const;

/** How Flat Lay should turn product inputs into packshot output(s). */
export const FLAT_LAY_OUTPUT_MODES = [
  "single",
  "separate",
  "combined",
] as const;

/** Min ordered product fronts for multi-product Flat Lay. */
export const FLAT_LAY_MIN_PRODUCT_IMAGES = 2;

/** Max ordered product fronts for multi-product Flat Lay. */
export const FLAT_LAY_MAX_PRODUCT_IMAGES = 4;

/** How multiple detected products should be composed in prompts. */
export const FLAT_LAY_COMPOSITION_TYPES = [
  "outfit",
  "multi_product",
] as const;

/** Controlled vision categories for Flat Lay V2 (model may not invent others). */
export const FLAT_LAY_PRODUCT_CATEGORIES = [
  "clothing",
  "shoes",
  "bags",
  "jewelry",
  "electronics",
  "cosmetics",
  "homeware",
  "plants",
  "accessories",
  "other",
] as const;

export type FlatLayProductCategory =
  (typeof FLAT_LAY_PRODUCT_CATEGORIES)[number];

export const FLAT_LAY_CLOTHING_SUBTYPES = [
  "tops",
  "bottoms",
  "dresses",
  "other_clothing",
] as const;

export type FlatLayClothingSubtype =
  (typeof FLAT_LAY_CLOTHING_SUBTYPES)[number];

export const FLAT_LAY_DETECTION_CONFIDENCE_FLOOR = 0.5;

export const FLAT_LAY_PROGRESS_MESSAGES = {
  preparing: "Getting things ready",
  detecting: "Identifying your product",
  generating: "Creating your product photo",
  saving: "Almost there",
  completed: "Your product photo is ready",
  failed: "Something went wrong. Please try again",
} as const;

export function getFlatLayProgressMessage(
  status: "pending" | "processing" | "completed" | "failed",
  stage: FlatLayGenerationStage,
) {
  if (status === "completed") {
    return FLAT_LAY_PROGRESS_MESSAGES.completed;
  }

  if (status === "failed") {
    return FLAT_LAY_PROGRESS_MESSAGES.failed;
  }

  return FLAT_LAY_PROGRESS_MESSAGES[stage];
}

function titleCaseLabel(value: string) {
  return value
    .trim()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/** Label shown while generating after detection lands (hidden once the result image appears). */
export function formatFlatLayDetectedProductLabel(
  category: string | null | undefined,
  productType: string | null | undefined,
): string | null {
  const type = productType?.trim() ?? "";
  const cat = category?.trim() ?? "";

  if (!type && !cat) {
    return null;
  }

  const categoryLabel = cat ? titleCaseLabel(cat) : "";

  if (type && categoryLabel && cat !== "other") {
    return `${categoryLabel} · ${type}`;
  }

  return type || categoryLabel;
}

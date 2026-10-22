export const OUTFIT_REFERENCE_VIEWS = [
  {
    id: "studio",
    label: "Studio",
    description: "Set the photo, model, and clothes",
  },
  {
    id: "results",
    label: "Results",
    description: "Review the generated photo",
  },
] as const;

export type OutfitReferenceView = (typeof OUTFIT_REFERENCE_VIEWS)[number]["id"];

export const DEFAULT_OUTFIT_REFERENCE_VIEW: OutfitReferenceView = "studio";

export const OUTFIT_MODEL_IDS = [
  "amani",
  "sade",
  "ayo",
  "diego",
  "ren",
  "iris",
] as const;

export const OUTFIT_SESSION_TITLE = "Project name";

export const OUTFIT_SESSION_NEW_LABEL = "New project";

export const OUTFIT_POLL_INTERVAL_MS = 1000;

export const DUMMY_OUTFIT_GENERATION_DELAY_MS = 800;

export const DUMMY_OUTFIT_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export const OUTFIT_GENERATION_STAGES = [
  "preparing",
  "generating",
  "saving",
] as const;

export type OutfitGenerationStage = (typeof OUTFIT_GENERATION_STAGES)[number];

export const OUTFIT_GENERATION_ERROR_CODES = [
  "validation",
  "upload",
  "prompt",
  "provider",
  "save",
  "network",
] as const;

export type OutfitGenerationErrorCode =
  (typeof OUTFIT_GENERATION_ERROR_CODES)[number];

export const OUTFIT_PROGRESS_MESSAGES = {
  preparing: "Getting things ready",
  generating: "Bringing your look to life",
  saving: "Almost there",
  completed: "Your images are ready",
  failed: "Something went wrong. Please try again",
} as const;

export function getOutfitProgressMessage(
  status: "pending" | "processing" | "completed" | "failed",
  stage: OutfitGenerationStage,
) {
  if (status === "completed") {
    return OUTFIT_PROGRESS_MESSAGES.completed;
  }

  if (status === "failed") {
    return OUTFIT_PROGRESS_MESSAGES.failed;
  }

  return OUTFIT_PROGRESS_MESSAGES[stage];
}

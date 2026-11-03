export const FLAT_LAY_LAB_LABEL = "Flat Lay";

export const FLAT_LAY_LAB_DESCRIPTION =
  "Upload a garment and generate a clean product flat-lay photo.";

export const FLAT_LAY_SESSION_TITLE = "Project Name";

export const FLAT_LAY_SESSION_NEW_LABEL = "New project";

export const FLAT_LAY_DOWNLOAD_FILENAME = "pakpush-flat-lay.jpeg";

export const FLAT_LAY_EMPTY_RESULT_LABEL = "No result yet";

export const FLAT_LAY_SETUP_HELPER = "Add a top front to generate a flat lay.";

export const FLAT_LAY_CHANGE_PROMPT_MAX_LENGTH = 500;

export const FLAT_LAY_POLL_INTERVAL_MS = 1000;

export const FLAT_LAY_GENERATION_ESTIMATE_MS = 45_000;

export const DUMMY_FLAT_LAY_GENERATION_DELAY_MS = 800;

export const DUMMY_FLAT_LAY_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export const FLAT_LAY_GENERATION_STAGES = [
  "preparing",
  "generating",
  "saving",
] as const;

export type FlatLayGenerationStage =
  (typeof FLAT_LAY_GENERATION_STAGES)[number];

export const FLAT_LAY_GENERATION_ERROR_CODES = [
  "validation",
  "upload",
  "prompt",
  "provider",
  "save",
  "network",
] as const;

export type FlatLayGenerationErrorCode =
  (typeof FLAT_LAY_GENERATION_ERROR_CODES)[number];

export const FLAT_LAY_PROGRESS_MESSAGES = {
  preparing: "Getting things ready",
  generating: "Creating your flat lay",
  saving: "Almost there",
  completed: "Your flat lay is ready",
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

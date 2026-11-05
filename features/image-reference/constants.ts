import type { ImageReferenceGenerationStage } from "@/types/image-reference-generation";

export type ImageReferenceView = "studio" | "results";

export const DEFAULT_IMAGE_REFERENCE_VIEW: ImageReferenceView = "results";

export const IMAGE_REFERENCE_MODEL_IDS = [
  "amani",
  "sade",
  "ayo",
  "diego",
  "ren",
  "iris",
] as const;

export const IMAGE_REFERENCE_LAB_LABEL = "Image Reference";

export const IMAGE_REFERENCE_LAB_DESCRIPTION =
  "Lock a fashion photo’s scene and dress the person in your garments.";

export const IMAGE_REFERENCE_SESSION_TITLE = "Project Name";

export const IMAGE_REFERENCE_SESSION_NEW_LABEL = "New project";

export const IMAGE_REFERENCE_CHANGE_PROMPT_MAX_LENGTH = 500;

export const IMAGE_REFERENCE_EDIT_SETTINGS_LABEL = "Edit chosen settings";

export const IMAGE_REFERENCE_BACK_TO_RESULT_LABEL = "Back to result";

export const IMAGE_REFERENCE_DOWNLOAD_FILENAME = "pakpush-image-reference.jpeg";

export const IMAGE_REFERENCE_EMPTY_RESULT_LABEL = "No result yet";

export const IMAGE_REFERENCE_SETUP_HELPER =
  "Add a photo and a top or bottom.";

export const IMAGE_REFERENCE_POLL_INTERVAL_MS = 1000;

export const DUMMY_IMAGE_REFERENCE_GENERATION_DELAY_MS = 800;

export const DUMMY_IMAGE_REFERENCE_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export const IMAGE_REFERENCE_GENERATION_STAGES = [
  "preparing",
  "generating",
  "saving",
] as const;

export const IMAGE_REFERENCE_GENERATION_ERROR_CODES = [
  "validation",
  "upload",
  "prompt",
  "provider",
  "save",
  "network",
] as const;

export const IMAGE_REFERENCE_PROGRESS_MESSAGES = {
  preparing: "Getting things ready",
  generating: "Bringing your look to life",
  saving: "Almost there",
  completed: "Your images are ready",
  failed: "Something went wrong. Please try again",
} as const;

export function getImageReferenceProgressMessage(
  status: "pending" | "processing" | "completed" | "failed",
  stage: ImageReferenceGenerationStage,
) {
  if (status === "completed") {
    return IMAGE_REFERENCE_PROGRESS_MESSAGES.completed;
  }

  if (status === "failed") {
    return IMAGE_REFERENCE_PROGRESS_MESSAGES.failed;
  }

  return IMAGE_REFERENCE_PROGRESS_MESSAGES[stage];
}

export const ON_MODEL_LAB_LABEL = "On-Model";

export const ON_MODEL_LAB_DESCRIPTION =
  "Dress a model in a top and a bottom and generate one full-body photo.";

export const ON_MODEL_SESSION_TITLE = "Project Name";

export const ON_MODEL_DOWNLOAD_FILENAME = "pakpush-on-model.jpeg";

export const ON_MODEL_BACK_DOWNLOAD_FILENAME = "pakpush-on-model-back.jpeg";

export const ON_MODEL_EMPTY_RESULT_LABEL = "No result yet";

export const ON_MODEL_SETUP_HELPER =
  "Add a model, a top front, and a bottom front.";

export const ON_MODEL_POLL_INTERVAL_MS = 1000;

export const ON_MODEL_GENERATION_ESTIMATE_MS = 45_000;

export const ON_MODEL_PAIR_GENERATION_ESTIMATE_MS = 90_000;

export const DUMMY_ON_MODEL_GENERATION_DELAY_MS = 800;

export const DUMMY_ON_MODEL_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export const DUMMY_ON_MODEL_GENERATION_BACK_OUTPUT_URL = "/dummy/back.jpeg";

export const ON_MODEL_GENERATION_STAGES = [
  "preparing",
  "generating",
  "saving",
] as const;

export type OnModelGenerationStage =
  (typeof ON_MODEL_GENERATION_STAGES)[number];

export const ON_MODEL_GENERATION_ERROR_CODES = [
  "validation",
  "upload",
  "prompt",
  "provider",
  "save",
  "network",
] as const;

export type OnModelGenerationErrorCode =
  (typeof ON_MODEL_GENERATION_ERROR_CODES)[number];

export const ON_MODEL_PROGRESS_MESSAGES = {
  preparing: "Getting things ready",
  generating: "Bringing your look to life",
  saving: "Almost there",
  completed: "Your photo is ready",
  failed: "Something went wrong. Please try again",
} as const;

export function getOnModelProgressMessage(
  status: "pending" | "processing" | "completed" | "failed",
  stage: OnModelGenerationStage,
) {
  if (status === "completed") {
    return ON_MODEL_PROGRESS_MESSAGES.completed;
  }

  if (status === "failed") {
    return ON_MODEL_PROGRESS_MESSAGES.failed;
  }

  return ON_MODEL_PROGRESS_MESSAGES[stage];
}

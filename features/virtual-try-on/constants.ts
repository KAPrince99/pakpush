import type { VirtualTryOnGenerationStage } from "@/types/virtual-try-on-generation";

export const VIRTUAL_TRY_ON_MODEL_IDS = [
  "amani",
  "amara",
  "ayo",
  "diego",
  "iris",
  "malik",
  "ren",
  "sade",
  "zael",
  "zola",
  "zoya",
] as const;

export const VIRTUAL_TRY_ON_PRODUCT_IDS = [
  "orange-glasses",
  "clear-glasses",
  "gray-glasses",
  "yellow-glasses",
] as const;

export const VIRTUAL_TRY_ON_LAB_LABEL = "Virtual Try-On";

export const VIRTUAL_TRY_ON_LAB_DESCRIPTION =
  "Upload a photo, put glasses on it, and generate campaign-quality shots.";

export const VIRTUAL_TRY_ON_SESSION_TITLE = "Project Name";

export const VIRTUAL_TRY_ON_DOWNLOAD_FILENAME = "pakpush-virtual-try-on.jpeg";

export const VIRTUAL_TRY_ON_EMPTY_RESULT_LABEL = "No result yet";

export const VIRTUAL_TRY_ON_POLL_INTERVAL_MS = 1000;

export const DUMMY_VIRTUAL_TRY_ON_GENERATION_DELAY_MS = 800;

export const DUMMY_VIRTUAL_TRY_ON_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export const VIRTUAL_TRY_ON_GENERATION_STAGES = [
  "preparing",
  "generating",
  "saving",
] as const;

export const VIRTUAL_TRY_ON_GENERATION_ERROR_CODES = [
  "validation",
  "upload",
  "prompt",
  "provider",
  "save",
  "network",
] as const;

export const VIRTUAL_TRY_ON_PRODUCT_SOURCES = ["preset", "upload"] as const;

export const VIRTUAL_TRY_ON_PROGRESS_MESSAGES = {
  preparing: "Getting things ready",
  generating: "Fitting the glasses",
  saving: "Almost there",
  completed: "Your images are ready",
  failed: "Something went wrong. Please try again",
} as const;

export function getVirtualTryOnProgressMessage(
  status: "pending" | "processing" | "completed" | "failed",
  stage: VirtualTryOnGenerationStage,
) {
  if (status === "completed") {
    return VIRTUAL_TRY_ON_PROGRESS_MESSAGES.completed;
  }

  if (status === "failed") {
    return VIRTUAL_TRY_ON_PROGRESS_MESSAGES.failed;
  }

  return VIRTUAL_TRY_ON_PROGRESS_MESSAGES[stage];
}

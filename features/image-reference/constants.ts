export const IMAGE_REFERENCE_VIEWS = [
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

export type ImageReferenceView = (typeof IMAGE_REFERENCE_VIEWS)[number]["id"];

export const DEFAULT_IMAGE_REFERENCE_VIEW: ImageReferenceView = "studio";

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

export const IMAGE_REFERENCE_BUFFER_CONNECT_PATH = "/api/buffer/connect";

export const IMAGE_REFERENCE_BUFFER_ACTION_LABEL = "Post to socials";

export const IMAGE_REFERENCE_BUFFER_CONNECT_TITLE =
  "Connect your social accounts";

export const IMAGE_REFERENCE_BUFFER_CONNECT_BODY =
  "Connect Buffer to Pak Studios to publish your generated fashion content to your social channels. You'll authorize Buffer first, then choose the social accounts you want to connect.";

export const IMAGE_REFERENCE_BUFFER_CONNECT_ACTION = "Connect Buffer";

export const IMAGE_REFERENCE_BUFFER_CHANNELS_TITLE = "Connect a social account";

export const IMAGE_REFERENCE_BUFFER_CHANNELS_BODY =
  "Your Buffer connection is ready. Connect at least one social account to start publishing from Pak Studios.";

export const IMAGE_REFERENCE_BUFFER_CHANNELS_ACTION = "Connect social accounts";

export const IMAGE_REFERENCE_BUFFER_NEW_TAB_NOTE =
  "You'll continue in a new tab.";

export const IMAGE_REFERENCE_BUFFER_TAB_BLOCKED =
  "Allow the new tab in your browser, then try again.";

export const IMAGE_REFERENCE_BUFFER_CHECKING_MESSAGE =
  "Checking your connection...";

export const IMAGE_REFERENCE_BUFFER_NO_ACCOUNTS_TITLE =
  "No social accounts connected yet";

export const IMAGE_REFERENCE_BUFFER_NO_ACCOUNTS_BODY =
  "Finish in the Buffer tab.";

export const IMAGE_REFERENCE_BUFFER_CHECK_AGAIN_LABEL = "Check connection";

export const IMAGE_REFERENCE_BUFFER_HANDOFF_POLL_MS = 3000;

export const IMAGE_REFERENCE_BUFFER_NEED_LOOK_MESSAGE =
  "Generate a look, then post it.";

export const IMAGE_REFERENCE_BUFFER_CHECK_MESSAGE =
  "Pak Studios could not check Buffer. Try again.";

export const IMAGE_REFERENCE_BUFFER_STILL_CONNECTED_MESSAGE =
  "Buffer is still connected.";

export const IMAGE_REFERENCE_BUFFER_RETURN_MESSAGES = {
  connected: "Buffer is connected.",
  denied: "Buffer was not connected.",
  error: "Buffer could not be connected. Try again.",
  expired: "That Buffer page expired. Start again from Post to socials.",
  mismatch: "Start Post to socials again from this tab.",
} as const;

export type ImageReferenceBufferReturn =
  keyof typeof IMAGE_REFERENCE_BUFFER_RETURN_MESSAGES;

export const IMAGE_REFERENCE_BUFFER_HOVER_LABEL = "Buffer";

export const IMAGE_REFERENCE_CHANGE_PROMPT_MAX_LENGTH = 500;

export const IMAGE_REFERENCE_NEXT_ACTIONS = [
  "Flat lay",
  "Wear glasses",
  "Wear bag",
  "Wear shoes",
  "Wear jewelry",
] as const;

export const IMAGE_REFERENCE_EDIT_SETTINGS_LABEL = "Edit chosen settings";

export const IMAGE_REFERENCE_BACK_TO_RESULT_LABEL = "Back to result";

export const IMAGE_REFERENCE_POLL_INTERVAL_MS = 1000;

export const DUMMY_IMAGE_REFERENCE_GENERATION_DELAY_MS = 800;

export const DUMMY_IMAGE_REFERENCE_GENERATION_OUTPUT_URL = "/dummy/front.jpeg";

export const IMAGE_REFERENCE_MOCK_GENERATION_MS = 10_000;

export const IMAGE_REFERENCE_MOCK_STAGE_MS = {
  preparing: 2_000,
  generating: 5_000,
  saving: 3_000,
} as const;

export const IMAGE_REFERENCE_GENERATION_STAGES = [
  "preparing",
  "generating",
  "saving",
] as const;

export type ImageReferenceGenerationStage = (typeof IMAGE_REFERENCE_GENERATION_STAGES)[number];

export const IMAGE_REFERENCE_GENERATION_ERROR_CODES = [
  "validation",
  "upload",
  "prompt",
  "provider",
  "save",
  "network",
] as const;

export type ImageReferenceGenerationErrorCode =
  (typeof IMAGE_REFERENCE_GENERATION_ERROR_CODES)[number];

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

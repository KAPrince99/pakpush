export const BUFFER_CONNECT_PATH = "/api/buffer/connect";

export const BUFFER_ACTION_LABEL = "Post to socials";

export type BufferGuideStep = {
  title: string;
  detail: string;
};

export const BUFFER_CONNECT_TITLE = "Connect your social accounts";

export const BUFFER_CONNECT_INTRO =
  "Follow these three steps to start publishing with pakpush.";

export const BUFFER_CONNECT_STEPS: readonly BufferGuideStep[] = [
  {
    title: "Connect your pakpush account to your Buffer account",
    detail: "Sign in or create a Buffer account, then authorize pakpush.",
  },
  {
    title: "Select your social accounts",
    detail: "Connect the social accounts you want to post to.",
  },
  {
    title: "Return to pakpush",
    detail:
      "Once you've connected your social accounts in Buffer, come back here to start publishing.",
  },
] as const;

/** @deprecated Prefer BUFFER_CONNECT_STEPS for UI. Kept for plain-text fallbacks. */
export const BUFFER_CONNECT_BODY = [
  BUFFER_CONNECT_INTRO,
  ...BUFFER_CONNECT_STEPS.map(
    (step, index) => `${index + 1}. ${step.title} — ${step.detail}`,
  ),
].join("\n");

export const BUFFER_CONNECT_ACTION = "Connect to Buffer";

export const BUFFER_CHANNELS_TITLE = "Select your social accounts";

export const BUFFER_CHANNELS_INTRO =
  "Finish setup in Buffer, then return here.";

export const BUFFER_CHANNELS_STEPS: readonly BufferGuideStep[] = [
  {
    title: "Select your social accounts",
    detail: "Connect the social accounts you want to post to.",
  },
  {
    title: "Return to pakpush",
    detail:
      "Once you've connected your social accounts in Buffer, come back here to start publishing.",
  },
] as const;

/** @deprecated Prefer BUFFER_CHANNELS_STEPS for UI. */
export const BUFFER_CHANNELS_BODY = [
  BUFFER_CHANNELS_INTRO,
  ...BUFFER_CHANNELS_STEPS.map(
    (step, index) => `${index + 1}. ${step.title} — ${step.detail}`,
  ),
].join("\n");

export const BUFFER_CHANNELS_ACTION = "Continue";

export const BUFFER_NEW_TAB_NOTE = "Opens in a new tab.";

export const BUFFER_TAB_BLOCKED = "Allow the new tab, then try again.";

export const BUFFER_CHECKING_MESSAGE = "Checking your connection...";

export const BUFFER_NO_ACCOUNTS_TITLE = "Return to pakpush";

export const BUFFER_NO_ACCOUNTS_BODY =
  "Once you've connected your social accounts in Buffer, come back here to start publishing.";

export const BUFFER_CHECK_AGAIN_LABEL = "Done";

export const BUFFER_HANDOFF_POLL_MS = 3000;

export const BUFFER_CHECK_MESSAGE =
  "pakpush could not check Buffer. Try again.";

export const BUFFER_STILL_CONNECTED_MESSAGE = "Buffer is still connected.";

export const BUFFER_RETURN_MESSAGES = {
  connected: "Buffer is connected.",
  denied: "Buffer was not connected.",
  error: "Buffer could not be connected. Try again.",
  expired: "That Buffer page expired. Start again from Post to socials.",
  mismatch: "Start Post to socials again from this tab.",
} as const;

export type BufferReturn = keyof typeof BUFFER_RETURN_MESSAGES;

export const BUFFER_HOVER_LABEL = "Buffer";

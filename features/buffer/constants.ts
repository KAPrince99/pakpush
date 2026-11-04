export const BUFFER_CONNECT_PATH = "/api/buffer/connect";

export const BUFFER_ACTION_LABEL = "Post to socials";

export const BUFFER_CONNECT_TITLE = "Connect your social accounts";

export const BUFFER_CONNECT_BODY =
  "Connect Buffer to Pak Push to publish your generated fashion content to your social channels. You'll authorize Buffer first, then choose the social accounts you want to connect.";

export const BUFFER_CONNECT_ACTION = "Connect Buffer";

export const BUFFER_CHANNELS_TITLE = "Connect a social account";

export const BUFFER_CHANNELS_BODY =
  "Your Buffer connection is ready. Connect at least one social account to start publishing from Pak Push.";

export const BUFFER_CHANNELS_ACTION = "Connect social accounts";

export const BUFFER_NEW_TAB_NOTE = "You'll continue in a new tab.";

export const BUFFER_TAB_BLOCKED =
  "Allow the new tab in your browser, then try again.";

export const BUFFER_CHECKING_MESSAGE = "Checking your connection...";

export const BUFFER_NO_ACCOUNTS_TITLE = "No social accounts connected yet";

export const BUFFER_NO_ACCOUNTS_BODY = "Finish in the Buffer tab.";

export const BUFFER_CHECK_AGAIN_LABEL = "Check connection";

export const BUFFER_HANDOFF_POLL_MS = 3000;

export const BUFFER_CHECK_MESSAGE = "Pak Push could not check Buffer. Try again.";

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

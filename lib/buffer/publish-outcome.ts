import { AppError } from "@/lib/errors/app-error";

export const BUFFER_PUBLISH_UNKNOWN_MESSAGE =
  "We couldn't confirm whether this post went through. Check before trying again.";

export function bufferPublishChannelOutcome(error: unknown) {
  // Known app failures (validation, prep/upload, timeouts) — not "unconfirmed".
  if (error instanceof AppError) {
    return {
      status: "failed" as const,
      errorMessage: error.message.slice(0, 200),
    };
  }

  return {
    status: "unknown" as const,
    errorMessage: BUFFER_PUBLISH_UNKNOWN_MESSAGE.slice(0, 200),
  };
}

import { AppError } from "@/lib/errors/app-error";

export const BUFFER_PUBLISH_UNKNOWN_MESSAGE =
  "We couldn't confirm whether this post was added to Buffer. Check Buffer before trying again.";

export function bufferPublishChannelOutcome(error: unknown) {
  if (error instanceof AppError && error.code === "VALIDATION") {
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

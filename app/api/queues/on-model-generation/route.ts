import { handleCallback } from "@vercel/queue";
import {
  ON_MODEL_QUEUE_VISIBILITY_TIMEOUT_SECONDS,
  onModelQueueFailureAction,
  onModelQueueMessageSchema,
  onModelQueueRetryDelaySeconds,
} from "@/services/on-model-generations/queue";
import { OnModelProviderBusyError } from "@/lib/ai/image-generation/on-model-retry";
import { AppError, logServerError } from "@/lib/errors";
import { markOnModelGenerationFailed } from "@/services/on-model-generations";
import { processLiveOnModelGeneration } from "@/services/on-model-generations/live-on-model-generation.service";

export const runtime = "nodejs";
export const maxDuration = 300;

async function markStopped(generationId: string) {
  try {
    await markOnModelGenerationFailed(
      generationId,
      "Generation stopped before it finished. Try again.",
      "provider",
    );
  } catch (error) {
    logServerError(error, "onModelQueue.markStopped");
  }
}

export const POST = handleCallback(
  async (message, metadata) => {
    const parsed = onModelQueueMessageSchema.safeParse(message);

    if (!parsed.success) {
      logServerError(parsed.error, "onModelQueue.payload");
      return;
    }

    try {
      await processLiveOnModelGeneration(parsed.data.generationId);
    } catch (error) {
      const action = onModelQueueFailureAction({
        error,
        deliveryCount: metadata.deliveryCount,
      });

      if (action === "retry") {
        throw error;
      }

      if (action === "fail") {
        if (error instanceof OnModelProviderBusyError) {
          try {
            await markOnModelGenerationFailed(
              parsed.data.generationId,
              error.message,
              "provider",
            );
          } catch (markError) {
            logServerError(markError, "onModelQueue.markBusy");
          }
        } else {
          await markStopped(parsed.data.generationId);
        }
      }

      if (error instanceof AppError && error.code === "NOT_FOUND") {
        return;
      }

      logServerError(error, "onModelQueue.process");
    }
  },
  {
    visibilityTimeoutSeconds: ON_MODEL_QUEUE_VISIBILITY_TIMEOUT_SECONDS,
    retry: (error, metadata) => {
      const action = onModelQueueFailureAction({
        error,
        deliveryCount: metadata.deliveryCount,
      });

      if (action === "acknowledge" || action === "fail") {
        return { acknowledge: true };
      }

      const delay = onModelQueueRetryDelaySeconds(error);

      if (delay != null) {
        return { afterSeconds: delay };
      }
    },
  },
);

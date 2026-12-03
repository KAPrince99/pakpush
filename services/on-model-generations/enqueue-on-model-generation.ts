import "server-only";

import { after } from "next/server";
import { send } from "@vercel/queue";
import {
  ON_MODEL_GENERATION_TOPIC,
  onModelGenerationQueueKey,
  onModelQueueHasCredentials,
  shouldUseOnModelQueue,
} from "@/services/on-model-generations/queue";
import { AppError, logServerError } from "@/lib/errors";
import {
  logModelGenerationQueueFallback,
  logModelGenerationScheduled,
} from "@/lib/posthog-logs";
import { processLiveOnModelGeneration } from "@/services/on-model-generations/live-on-model-generation.service";

let warnedAboutLocalQueue = false;

function runInRequest(generationId: string) {
  after(() => processLiveOnModelGeneration(generationId));
}

export async function enqueueOnModelGeneration(generation: {
  id: string;
  updated_at: string;
}) {
  const useQueue = shouldUseOnModelQueue({
    nodeEnv: process.env.NODE_ENV,
    hasCredentials: onModelQueueHasCredentials(),
  });

  if (!useQueue) {
    if (!warnedAboutLocalQueue) {
      warnedAboutLocalQueue = true;
      console.warn(
        "[onModelQueue] Local queue credentials are missing, so this generation runs in the request. Link the Vercel project and pull env to use the queue.",
      );
    }

    logModelGenerationScheduled("in_request");
    runInRequest(generation.id);
    return;
  }

  try {
    await send(
      ON_MODEL_GENERATION_TOPIC,
      { generationId: generation.id },
      { idempotencyKey: onModelGenerationQueueKey(generation) },
    );
    logModelGenerationScheduled("queue");
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      logServerError(error, "enqueueOnModelGeneration.fallback");
      logModelGenerationQueueFallback();
      logModelGenerationScheduled("in_request");
      runInRequest(generation.id);
      return;
    }

    logServerError(error, "enqueueOnModelGeneration");
    throw new AppError("Unable to start generation. Try again.", "INTERNAL", 500);
  }
}

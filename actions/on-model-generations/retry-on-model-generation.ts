"use server";

import { runAction } from "@/lib/actions/run-action";
import { AppError } from "@/lib/errors";
import { ON_MODEL_ACTIVE_GENERATION_MESSAGE } from "@/features/on-model/limits";
import { getGenerationMode } from "@/lib/generations/mode";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import {
  getOnModelGenerationById,
  getProcessingOnModelGeneration,
  markOnModelGenerationFailed,
  retryOnModelGeneration,
} from "@/services/on-model-generations";
import { processDummyOnModelGeneration } from "@/services/on-model-generations/dummy-on-model-generation.service";
import { enqueueOnModelGeneration } from "@/services/on-model-generations/enqueue-on-model-generation";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { OnModelGeneration } from "@/types/on-model-generation";

export async function retryOnModelGenerationAction(
  generationId: string,
): Promise<ActionResult<OnModelGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const inProgress = await getProcessingOnModelGeneration(user.id);

    if (inProgress) {
      if (getGenerationMode() === "dummy") {
        return processDummyOnModelGeneration(inProgress.id);
      }

      return inProgress;
    }

    const parsedId = onModelGenerationIdSchema.parse(generationId);
    let generation: OnModelGeneration;

    try {
      generation = await retryOnModelGeneration(user.id, parsedId);
    } catch (error) {
      if (
        error instanceof AppError &&
        error.message === ON_MODEL_ACTIVE_GENERATION_MESSAGE
      ) {
        const active = await getProcessingOnModelGeneration(user.id);

        if (active) {
          if (getGenerationMode() === "dummy") {
            return processDummyOnModelGeneration(active.id);
          }

          return active;
        }
      }

      throw error;
    }

    if (generation.status === "completed") {
      return generation;
    }

    if (getGenerationMode() === "dummy") {
      return processDummyOnModelGeneration(generation.id);
    }

    try {
      await enqueueOnModelGeneration(generation);
    } catch (error) {
      const message =
        error instanceof AppError
          ? error.message
          : "Unable to start generation. Try again.";
      await markOnModelGenerationFailed(generation.id, message, "network");
      const failed = await getOnModelGenerationById(generation.id, user.id);

      if (!failed) {
        throw error;
      }

      return failed;
    }

    return generation;
  }, "retryOnModelGenerationAction");
}

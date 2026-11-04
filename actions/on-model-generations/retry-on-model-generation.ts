"use server";

import { runAction } from "@/lib/actions/run-action";
import { AppError } from "@/lib/errors";
import { ON_MODEL_ACTIVE_GENERATION_MESSAGE } from "@/services/on-model-generations/limits";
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
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";
import type { OnModelGeneration, OnModelGenerationView } from "@/types/on-model-generation";

export async function retryOnModelGenerationAction(
  generationId: string,
): Promise<ActionResult<OnModelGenerationView>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const inProgress = await getProcessingOnModelGeneration(user.id);

    if (inProgress) {
      if (getGenerationMode() === "dummy") {
        return toOnModelGenerationView(
          await processDummyOnModelGeneration(inProgress.id),
        );
      }

      return toOnModelGenerationView(inProgress);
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
            return toOnModelGenerationView(
              await processDummyOnModelGeneration(active.id),
            );
          }

          return toOnModelGenerationView(active);
        }
      }

      throw error;
    }

    if (generation.status === "completed") {
      return toOnModelGenerationView(generation);
    }

    if (getGenerationMode() === "dummy") {
      return toOnModelGenerationView(
        await processDummyOnModelGeneration(generation.id),
      );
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

      return toOnModelGenerationView(failed);
    }

    return toOnModelGenerationView(generation);
  }, "retryOnModelGenerationAction");
}

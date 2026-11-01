"use server";

import { runAction } from "@/lib/actions/run-action";
import { AppError } from "@/lib/errors";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import {
  getOnModelGenerationById,
  markOnModelGenerationFailed,
  retryOnModelGeneration,
} from "@/services/on-model-generations";
import { enqueueOnModelGeneration } from "@/services/on-model-generations/enqueue-on-model-generation";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { OnModelGeneration } from "@/types/on-model-generation";

export async function retryOnModelGenerationAction(
  generationId: string,
): Promise<ActionResult<OnModelGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = onModelGenerationIdSchema.parse(generationId);
    const generation = await retryOnModelGeneration(user.id, parsedId);

    if (generation.status === "completed") {
      return generation;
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

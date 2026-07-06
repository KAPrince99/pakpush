"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import { generationIdSchema } from "@/schemas/generations/generation.schema";
import { retryGeneration } from "@/services/generations";
import { processDummyGeneration } from "@/services/generations/dummy-generation.service";
import { processLiveGeneration } from "@/services/generations/live-generation.service";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { Generation } from "@/types/generation";

export async function retryGenerationAction(
  generationId: string,
): Promise<ActionResult<Generation>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = generationIdSchema.parse(generationId);

    const generation = await retryGeneration(user.id, parsedId);

    if (getGenerationMode() === "dummy") {
      return processDummyGeneration(generation.id);
    }

    after(() => processLiveGeneration(generation.id));
    return generation;
  }, "retryGenerationAction");
}

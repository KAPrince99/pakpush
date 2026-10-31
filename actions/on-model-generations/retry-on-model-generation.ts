"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import { retryOnModelGeneration } from "@/services/on-model-generations";
import { processLiveOnModelGeneration } from "@/services/on-model-generations/live-on-model-generation.service";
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

    after(() => processLiveOnModelGeneration(generation.id));
    return generation;
  }, "retryOnModelGenerationAction");
}

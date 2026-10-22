"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import { outfitGenerationIdSchema } from "@/schemas/outfit/outfit-generation.schema";
import { retryOutfitGeneration } from "@/services/outfit-generations";
import { processDummyOutfitGeneration } from "@/services/outfit-generations/dummy-outfit-generation.service";
import { processLiveOutfitGeneration } from "@/services/outfit-generations/live-outfit-generation.service";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { OutfitGeneration } from "@/types/outfit-generation";

export async function retryOutfitGenerationAction(
  generationId: string,
): Promise<ActionResult<OutfitGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = outfitGenerationIdSchema.parse(generationId);
    const generation = await retryOutfitGeneration(user.id, parsedId);

    if (generation.status === "completed") {
      return generation;
    }

    if (getGenerationMode() === "dummy") {
      return processDummyOutfitGeneration(generation.id);
    }

    after(() => processLiveOutfitGeneration(generation.id));
    return generation;
  }, "retryOutfitGenerationAction");
}

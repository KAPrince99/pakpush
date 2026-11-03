"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { getGenerationMode } from "@/lib/generations/mode";
import { flatLayGenerationIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import { retryFlatLayGeneration } from "@/services/flat-lay-generations";
import { processDummyFlatLayGeneration } from "@/services/flat-lay-generations/dummy-flat-lay-generation.service";
import { processLiveFlatLayGeneration } from "@/services/flat-lay-generations/live-flat-lay-generation.service";
import { syncCurrentUser } from "@/services/users/user.service";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

export async function retryFlatLayGenerationAction(
  generationId: string,
): Promise<ActionResult<FlatLayGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = flatLayGenerationIdSchema.parse(generationId);
    const generation = await retryFlatLayGeneration(user.id, parsedId);

    if (generation.status === "completed") {
      return generation;
    }

    if (getGenerationMode() === "dummy") {
      return processDummyFlatLayGeneration(generation.id);
    }

    after(() => processLiveFlatLayGeneration(generation.id));
    return generation;
  }, "retryFlatLayGenerationAction");
}

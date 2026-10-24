"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import { imageReferenceGenerationIdSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import { retryImageReferenceGeneration } from "@/services/image-reference-generations";
import { processDummyImageReferenceGeneration } from "@/services/image-reference-generations/dummy-image-reference-generation.service";
import { processLiveImageReferenceGeneration } from "@/services/image-reference-generations/live-image-reference-generation.service";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

export async function retryImageReferenceGenerationAction(
  generationId: string,
): Promise<ActionResult<ImageReferenceGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = imageReferenceGenerationIdSchema.parse(generationId);
    const generation = await retryImageReferenceGeneration(user.id, parsedId);

    if (generation.status === "completed") {
      return generation;
    }

    if (getGenerationMode() === "dummy") {
      return processDummyImageReferenceGeneration(generation.id);
    }

    after(() => processLiveImageReferenceGeneration(generation.id));
    return generation;
  }, "retryImageReferenceGenerationAction");
}

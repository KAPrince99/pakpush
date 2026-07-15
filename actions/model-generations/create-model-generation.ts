"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import { createModelGenerationActionInputSchema } from "@/schemas/model-generation/model-generation.schema";
import {
  createModelGeneration,
  processDummyModelGeneration,
  processLiveModelGeneration,
} from "@/services/model-generations";
import { uploadModelImage } from "@/services/storage";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { ModelGeneration } from "@/types/model-generation";
import type { CreateModelGenerationActionInput } from "@/schemas/model-generation/model-generation.schema";

export async function createModelGenerationAction(
  input: CreateModelGenerationActionInput,
): Promise<ActionResult<ModelGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createModelGenerationActionInputSchema.parse(input);

    const uploadedUrls: string[] = [];

    for (const file of parsed.sourceFiles) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const { publicUrl } = await uploadModelImage(user.id, buffer, {
        contentType: file.type || "image/jpeg",
      });
      uploadedUrls.push(publicUrl);
    }

    const primaryUrl = uploadedUrls[0];

    if (!primaryUrl) {
      throw new Error("Upload at least one photo.");
    }

    const generation = await createModelGeneration(user.id, {
      sourceImageUrl: primaryUrl,
      sourceImageUrls: uploadedUrls,
      userPrompt: parsed.userPrompt,
    });

    if (getGenerationMode() === "dummy") {
      return processDummyModelGeneration(generation.id);
    }

    after(() => processLiveModelGeneration(generation.id));
    return generation;
  }, "createModelGenerationAction");
}

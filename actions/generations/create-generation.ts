"use server";

import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import { createGenerationActionInputSchema } from "@/schemas/generations/generation.schema";
import { createGeneration } from "@/services/generations";
import { processDummyGeneration } from "@/services/generations/dummy-generation.service";
import { uploadModelImage } from "@/services/storage";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { Generation } from "@/types/generation";
import type { CreateGenerationActionInput } from "@/schemas/generations/generation.schema";

export async function createGenerationAction(
  input: CreateGenerationActionInput,
): Promise<ActionResult<Generation>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createGenerationActionInputSchema.parse(input);

    if (parsed.modelSource === "upload") {
      const file = parsed.modelFile;
      const buffer = Buffer.from(await file.arrayBuffer());
      const { fileId, publicUrl } = await uploadModelImage(user.id, buffer, {
        contentType: file.type || "image/jpeg",
      });

      const generation = await createGeneration(user.id, {
        productRef: parsed.productRef,
        modelSource: "upload",
        modelRef: fileId,
        modelImageUrl: publicUrl,
      });

      if (getGenerationMode() === "dummy") {
        return processDummyGeneration(generation.id);
      }

      return generation;
    }

    const generation = await createGeneration(user.id, {
      productRef: parsed.productRef,
      modelSource: "preset",
      modelRef: parsed.modelRef,
    });

    if (getGenerationMode() === "dummy") {
      return processDummyGeneration(generation.id);
    }

    return generation;
  }, "createGenerationAction");
}

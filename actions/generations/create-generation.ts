"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import { CUSTOM_PRODUCT_REF } from "@/features/products/catalog";
import { createGenerationActionInputSchema } from "@/schemas/generations/generation.schema";
import { createGeneration } from "@/services/generations";
import { processDummyGeneration } from "@/services/generations/dummy-generation.service";
import { processLiveGeneration } from "@/services/generations/live-generation.service";
import { uploadModelImage } from "@/services/storage";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { Generation } from "@/types/generation";
import type { CreateGenerationActionInput } from "@/schemas/generations/generation.schema";

async function uploadOptionalImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return publicUrl;
}

export async function createGenerationAction(
  input: CreateGenerationActionInput,
): Promise<ActionResult<Generation>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createGenerationActionInputSchema.parse(input);

    let generation: Generation;

    const clothingImageUrl = parsed.clothingFile
      ? await uploadOptionalImage(user.id, parsed.clothingFile)
      : undefined;

    const productImageUrl =
      parsed.productSource === "upload"
        ? await uploadOptionalImage(user.id, parsed.productFile)
        : undefined;
    const productRef =
      parsed.productSource === "upload"
        ? CUSTOM_PRODUCT_REF
        : parsed.productRef;

    if (parsed.modelSource === "upload") {
      const file = parsed.modelFile;
      const buffer = Buffer.from(await file.arrayBuffer());
      const { fileId, publicUrl } = await uploadModelImage(user.id, buffer, {
        contentType: file.type || "image/jpeg",
      });

      generation = await createGeneration(user.id, {
        productRef,
        ...(productImageUrl ? { productImageUrl } : {}),
        modelSource: "upload",
        modelRef: fileId,
        modelImageUrl: publicUrl,
        ...(clothingImageUrl ? { clothingImageUrl } : {}),
      });
    } else {
      generation = await createGeneration(user.id, {
        productRef,
        ...(productImageUrl ? { productImageUrl } : {}),
        modelSource: "preset",
        modelRef: parsed.modelRef,
        ...(clothingImageUrl ? { clothingImageUrl } : {}),
      });
    }

    // Dummy mode processes synchronously so the placeholder is ready on return.
    if (getGenerationMode() === "dummy") {
      return processDummyGeneration(generation.id);
    }

    // Live mode runs after the response is sent so slow inference never blocks
    // the request; the client polls generation status for processing/completed.
    after(() => processLiveGeneration(generation.id));
    return generation;
  }, "createGenerationAction");
}

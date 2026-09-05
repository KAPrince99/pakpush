"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import { CUSTOM_PRODUCT_REF } from "@/features/products/catalog";
import {
  createReferenceGenerationActionInputSchema,
  type CreateReferenceGenerationActionInput,
} from "@/schemas/reference/reference-generation.schema";
import { createReferenceGeneration } from "@/services/reference-generations";
import { processDummyReferenceGeneration } from "@/services/reference-generations/dummy-reference-generation.service";
import { processLiveReferenceGeneration } from "@/services/reference-generations/live-reference-generation.service";
import { uploadModelImage } from "@/services/storage";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { ReferenceGeneration } from "@/types/reference-generation";

async function uploadOptionalImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return publicUrl;
}

export async function createReferenceGenerationAction(
  input: CreateReferenceGenerationActionInput,
): Promise<ActionResult<ReferenceGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createReferenceGenerationActionInputSchema.parse(input);

    const referenceBuffer = Buffer.from(
      await parsed.referenceFile.arrayBuffer(),
    );
    const { publicUrl: referenceImageUrl } = await uploadModelImage(
      user.id,
      referenceBuffer,
      { contentType: parsed.referenceFile.type || "image/jpeg" },
    );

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

    let generation: ReferenceGeneration;

    if (parsed.modelSource === "upload") {
      const modelBuffer = Buffer.from(await parsed.modelFile.arrayBuffer());
      const { fileId, publicUrl: modelImageUrl } = await uploadModelImage(
        user.id,
        modelBuffer,
        { contentType: parsed.modelFile.type || "image/jpeg" },
      );

      generation = await createReferenceGeneration(user.id, {
        referenceImageUrl,
        productRef,
        ...(productImageUrl ? { productImageUrl } : {}),
        modelSource: "upload",
        modelRef: fileId,
        modelImageUrl,
        userPrompt: parsed.userPrompt,
        ...(clothingImageUrl ? { clothingImageUrl } : {}),
      });
    } else {
      generation = await createReferenceGeneration(user.id, {
        referenceImageUrl,
        productRef,
        ...(productImageUrl ? { productImageUrl } : {}),
        modelSource: "preset",
        modelRef: parsed.modelRef,
        userPrompt: parsed.userPrompt,
        ...(clothingImageUrl ? { clothingImageUrl } : {}),
      });
    }

    if (getGenerationMode() === "dummy") {
      return processDummyReferenceGeneration(generation.id);
    }

    after(() => processLiveReferenceGeneration(generation.id));
    return generation;
  }, "createReferenceGenerationAction");
}

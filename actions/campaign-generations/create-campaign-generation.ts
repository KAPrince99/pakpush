"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import {
  createCampaignGenerationActionInputSchema,
  type CreateCampaignGenerationActionInput,
} from "@/schemas/campaign/campaign-generation.schema";
import {
  CUSTOM_PRODUCT_NAME,
  CUSTOM_PRODUCT_REF,
  getProductById,
} from "@/features/products/catalog";
import { createCampaignGeneration } from "@/services/campaign-generations";
import { processDummyCampaignGeneration } from "@/services/campaign-generations/dummy-campaign-generation.service";
import { processLiveCampaignGeneration } from "@/services/campaign-generations/live-campaign-generation.service";
import { uploadModelImage } from "@/services/storage";
import { syncCurrentUser } from "@/services/users/user.service";
import { AppError } from "@/lib/errors";
import type { ActionResult } from "@/lib/actions/result";
import type { CampaignGeneration } from "@/types/campaign-generation";

async function uploadOptionalImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return publicUrl;
}

export async function createCampaignGenerationAction(
  input: CreateCampaignGenerationActionInput,
): Promise<ActionResult<CampaignGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createCampaignGenerationActionInputSchema.parse(input);

    const referenceBuffer = Buffer.from(
      await parsed.referenceFile.arrayBuffer(),
    );
    const { publicUrl: referenceImageUrl } = await uploadModelImage(
      user.id,
      referenceBuffer,
      { contentType: parsed.referenceFile.type || "image/jpeg" },
    );

    let productRef: string;
    let productImageUrl: string;
    let productName: string;

    if (parsed.productSource === "upload") {
      productRef = CUSTOM_PRODUCT_REF;
      productImageUrl = await uploadOptionalImage(user.id, parsed.productFile);
      productName = CUSTOM_PRODUCT_NAME;
    } else {
      const product = getProductById(parsed.productRef);

      if (!product) {
        throw AppError.validation("Selected product was not found.");
      }

      productRef = product.id;
      productImageUrl = product.imageUrl;
      productName = product.name;
    }

    const generation = await createCampaignGeneration(user.id, {
      referenceImageUrl,
      productRef,
      productImageUrl,
      productName,
      userPrompt: parsed.userPrompt,
    });

    if (getGenerationMode() === "dummy") {
      return processDummyCampaignGeneration(generation.id);
    }

    after(() => processLiveCampaignGeneration(generation.id));
    return generation;
  }, "createCampaignGenerationAction");
}

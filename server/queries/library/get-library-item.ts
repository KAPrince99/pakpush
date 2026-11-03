"use server";

import { modelGenerationIdSchema } from "@/schemas/model-generation/model-generation.schema";
import { getModelGenerationById } from "@/services/model-generations";
import { getGenerationById } from "@/services/generations";
import { getCampaignGenerationById } from "@/services/campaign-generations";
import { getFlatLayGenerationById } from "@/services/flat-lay-generations";
import { getImageReferenceGenerationById } from "@/services/image-reference-generations";
import { getOnModelGenerationById } from "@/services/on-model-generations";
import { getReferenceGenerationById } from "@/services/reference-generations";
import { requireCurrentUser } from "@/services/users/user.service";
import type { LibraryItem, LibraryItemKind } from "@/features/library/types";

export async function getLibraryItemQuery(
  kind: LibraryItemKind,
  id: string,
): Promise<LibraryItem> {
  const user = await requireCurrentUser();
  const parsedId = modelGenerationIdSchema.parse(id);

  if (kind === "model") {
    const generation = await getModelGenerationById(parsedId, user.id);

    if (!generation?.output_url) {
      throw new Error("Model generation not found.");
    }

    return {
      kind: "model",
      id: generation.id,
      created_at: generation.created_at,
      output_url: generation.output_url,
      source_image_url: generation.source_image_url,
      generation,
    };
  }

  if (kind === "reference") {
    const generation = await getReferenceGenerationById(parsedId, user.id);

    if (!generation?.output_url) {
      throw new Error("Reference generation not found.");
    }

    return {
      kind: "reference",
      id: generation.id,
      created_at: generation.created_at,
      output_url: generation.output_url,
      reference_image_url: generation.reference_image_url,
      generation,
    };
  }

  if (kind === "campaign") {
    const generation = await getCampaignGenerationById(parsedId, user.id);

    if (!generation?.output_url) {
      throw new Error("Campaign generation not found.");
    }

    return {
      kind: "campaign",
      id: generation.id,
      created_at: generation.created_at,
      output_url: generation.output_url,
      reference_image_url: generation.reference_image_url,
      generation,
    };
  }

  if (kind === "on-model") {
    const generation = await getOnModelGenerationById(parsedId, user.id);

    if (!generation?.output_url) {
      throw new Error("On-Model generation not found.");
    }

    return {
      kind: "on-model",
      id: generation.id,
      created_at: generation.created_at,
      output_url: generation.output_url,
      generation,
    };
  }

  if (kind === "image-reference") {
    const generation = await getImageReferenceGenerationById(parsedId, user.id);

    if (!generation?.output_url || !generation.reference_image_url) {
      throw new Error("Image reference generation not found.");
    }

    return {
      kind: "image-reference",
      id: generation.id,
      created_at: generation.created_at,
      output_url: generation.output_url,
      reference_image_url: generation.reference_image_url,
      generation,
    };
  }

  if (kind === "flat-lay") {
    const generation = await getFlatLayGenerationById(parsedId, user.id);

    if (!generation?.output_url) {
      throw new Error("Flat Lay generation not found.");
    }

    return {
      kind: "flat-lay",
      id: generation.id,
      created_at: generation.created_at,
      output_url: generation.output_url,
      generation,
    };
  }

  const generation = await getGenerationById(parsedId, user.id);

  if (!generation?.output_url) {
    throw new Error("Generation not found.");
  }

  return {
    kind: "try-on",
    id: generation.id,
    created_at: generation.created_at,
    output_url: generation.output_url,
    generation,
  };
}

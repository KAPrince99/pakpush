import "server-only";

import { AppError } from "@/lib/errors";
import {
  toLibraryCampaignItem,
  toLibraryFlatLayItem,
  toLibraryImageReferenceItem,
  toLibraryModelItem,
  toLibraryOnModelItem,
  toLibraryReferenceItem,
  toLibraryTryOnItem,
} from "@/services/library/library-item-view";
import { getCampaignGenerationById } from "@/services/campaign-generations";
import { getFlatLayGenerationById } from "@/services/flat-lay-generations";
import { getGenerationById } from "@/services/generations";
import { getImageReferenceGenerationById } from "@/services/image-reference-generations";
import { getModelGenerationById } from "@/services/model-generations";
import { getOnModelGenerationById } from "@/services/on-model-generations";
import { getReferenceGenerationById } from "@/services/reference-generations";
import type { LibraryItem, LibraryItemKind } from "@/features/library/types";

export async function getLibraryItemForUser(
  userId: string,
  kind: LibraryItemKind,
  id: string,
): Promise<LibraryItem> {
  if (kind === "model") {
    const generation = await getModelGenerationById(id, userId);
    const item = generation ? toLibraryModelItem(generation) : null;

    if (!item) {
      throw AppError.notFound("Model generation not found.");
    }

    return item;
  }

  if (kind === "reference") {
    const generation = await getReferenceGenerationById(id, userId);
    const item = generation ? toLibraryReferenceItem(generation) : null;

    if (!item) {
      throw AppError.notFound("Reference generation not found.");
    }

    return item;
  }

  if (kind === "campaign") {
    const generation = await getCampaignGenerationById(id, userId);
    const item = generation ? toLibraryCampaignItem(generation) : null;

    if (!item) {
      throw AppError.notFound("Campaign generation not found.");
    }

    return item;
  }

  if (kind === "on-model") {
    const generation = await getOnModelGenerationById(id, userId);
    const item = generation ? toLibraryOnModelItem(generation) : null;

    if (!item) {
      throw AppError.notFound("On-Model generation not found.");
    }

    return item;
  }

  if (kind === "image-reference") {
    const generation = await getImageReferenceGenerationById(id, userId);
    const item = generation ? toLibraryImageReferenceItem(generation) : null;

    if (!item) {
      throw AppError.notFound("Image reference generation not found.");
    }

    return item;
  }

  if (kind === "flat-lay") {
    const generation = await getFlatLayGenerationById(id, userId);
    const item = generation ? toLibraryFlatLayItem(generation) : null;

    if (!item) {
      throw AppError.notFound("Flat Lay generation not found.");
    }

    return item;
  }

  const generation = await getGenerationById(id, userId);
  const item = generation ? toLibraryTryOnItem(generation) : null;

  if (!item) {
    throw AppError.notFound("Generation not found.");
  }

  return item;
}

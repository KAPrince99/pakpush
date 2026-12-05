import "server-only";

import type { CaptionProductContext } from "@/lib/ai/caption/types";
import { AppError } from "@/lib/errors";
import { buildFlatLayCaptionHints } from "@/services/captions/build-flat-lay-hints";
import {
  buildImageReferenceCaptionHints,
  buildOnModelCaptionHints,
} from "@/services/captions/build-on-model-hints";
import { matchCaptionSourcesByImageUrls } from "@/services/captions/match-caption-sources";
import { getCompletedFlatLayGenerationsByOutputUrls } from "@/services/flat-lay-generations";
import { getCompletedImageReferenceGenerationsByOutputUrls } from "@/services/image-reference-generations";
import { getCompletedOnModelGenerationsByOutputUrls } from "@/services/on-model-generations";
import { getProjectById } from "@/services/projects";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";

function uniqueJoined(
  values: Array<string | null | undefined>,
  separator = " · ",
): string | undefined {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(trimmed);
  }
  return result.length > 0 ? result.join(separator) : undefined;
}

function mergeSelectedProducts(
  ...values: Array<string | null | undefined>
): string | undefined {
  return uniqueJoined(
    values.flatMap((value) =>
      value
        ? value.split(",").map((part) => part.trim())
        : [],
    ),
    ", ",
  );
}

/**
 * Resolve selected public image URLs to caption context.
 * Supports Flat Lay (`output_url`), On-Model (`output_url` / `output_back_url`),
 * and Image Reference (`output_url`). Metadata is optional; every URL must match
 * a completed studio output.
 */
export async function resolveCaptionContext(input: {
  userId: string;
  imageUrls: readonly string[];
  platform?: string;
  instructions?: string;
  existingCaption?: string;
}): Promise<CaptionProductContext> {
  const imageUrls = [...new Set(input.imageUrls.map((url) => url.trim()))];

  if (imageUrls.length === 0) {
    throw AppError.validation("Select at least one image.");
  }

  const [flatLay, onModel, imageReference] = await Promise.all([
    getCompletedFlatLayGenerationsByOutputUrls(input.userId, imageUrls),
    getCompletedOnModelGenerationsByOutputUrls(input.userId, imageUrls),
    getCompletedImageReferenceGenerationsByOutputUrls(input.userId, imageUrls),
  ]);

  const sources = matchCaptionSourcesByImageUrls({
    urls: imageUrls,
    flatLay,
    onModel,
    imageReference,
  });

  const flatLayRows: FlatLayGeneration[] = [];
  const onModelRows: OnModelGeneration[] = [];
  const imageReferenceRows: ImageReferenceGeneration[] = [];
  const seenFlatLay = new Set<string>();
  const seenOnModel = new Set<string>();
  const seenImageReference = new Set<string>();

  for (const source of sources) {
    if (source.kind === "flat_lay") {
      if (!seenFlatLay.has(source.generation.id)) {
        seenFlatLay.add(source.generation.id);
        flatLayRows.push(source.generation);
      }
    } else if (source.kind === "on_model") {
      if (!seenOnModel.has(source.generation.id)) {
        seenOnModel.add(source.generation.id);
        onModelRows.push(source.generation);
      }
    } else if (!seenImageReference.has(source.generation.id)) {
      seenImageReference.add(source.generation.id);
      imageReferenceRows.push(source.generation);
    }
  }

  const flatLayHints = buildFlatLayCaptionHints(flatLayRows);
  const onModelHints = buildOnModelCaptionHints(onModelRows);
  const imageReferenceHints =
    buildImageReferenceCaptionHints(imageReferenceRows);

  const studio =
    imageReferenceRows.length > 0
      ? "image_reference"
      : onModelRows.length > 0
        ? "on_model"
        : "flat_lay";

  const generationNote = uniqueJoined([
    flatLayHints.generationNote,
    onModelHints.generationNote,
    imageReferenceHints.generationNote,
  ]);

  const selectedProducts = mergeSelectedProducts(
    onModelHints.selectedProducts,
    imageReferenceHints.selectedProducts,
  );

  let projectName: string | undefined;
  const projectId =
    flatLayRows.find((row) => row.project_id)?.project_id ??
    onModelRows.find((row) => row.project_id)?.project_id ??
    imageReferenceRows.find((row) => row.project_id)?.project_id;
  if (projectId) {
    const project = await getProjectById(projectId, input.userId);
    const name = project?.name?.trim();
    if (name) {
      projectName = name;
    }
  }

  return {
    productImageUrls: imageUrls,
    studio,
    productKind: flatLayHints.productKind,
    productType: flatLayHints.productType,
    generationNote,
    projectName,
    multiProductFacts: flatLayHints.multiProductFacts,
    selectedProducts,
    platform: input.platform,
    instructions: input.instructions,
    existingCaption: input.existingCaption,
  };
}

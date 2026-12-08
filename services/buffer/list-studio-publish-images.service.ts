import "server-only";

import {
  STUDIO_PUBLISH_IMAGE_PAGE_SIZE,
  type StudioPublishImage,
  type StudioPublishImagesPage,
} from "@/lib/buffer/studio-publish-images";
import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";
import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import { listCompletedFlatLayGenerationsForUser } from "@/services/flat-lay-generations";
import { listCompletedImageReferenceGenerationsForUser } from "@/services/image-reference-generations";
import { listCompletedOnModelGenerationsForUser } from "@/services/on-model-generations";
import { listCompletedVirtualTryOnGenerationsForUser } from "@/services/virtual-try-on-generations";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";
import type { VirtualTryOnGeneration } from "@/types/virtual-try-on-generation";

export { STUDIO_PUBLISH_IMAGE_PAGE_SIZE };
export type { StudioPublishImage, StudioPublishImagesPage };

const SOURCE_PAGE_SIZE = 50;

async function listSourceUpTo<T>(
  take: number,
  loadPage: (options: { limit: number; offset: number }) => Promise<T[]>,
): Promise<{ rows: T[]; exhausted: boolean }> {
  const rows: T[] = [];
  let offset = 0;

  while (rows.length < take) {
    const limit = Math.min(SOURCE_PAGE_SIZE, take - rows.length);
    const page = await loadPage({ limit, offset });
    rows.push(...page);

    if (page.length < limit) {
      return { rows, exhausted: true };
    }

    offset += page.length;
  }

  return { rows, exhausted: false };
}

function toPublishImages(input: {
  flatLay: FlatLayGeneration[];
  onModel: OnModelGeneration[];
  imageReference: ImageReferenceGeneration[];
  virtualTryOn: VirtualTryOnGeneration[];
}): StudioPublishImage[] {
  const images: StudioPublishImage[] = [];

  for (const generation of input.flatLay) {
    if (!generation.output_url || !isPublicImageUrl(generation.output_url)) {
      continue;
    }

    images.push({
      id: `flat-lay:${generation.id}`,
      imageUrl: generation.output_url,
      createdAt: generation.created_at,
      kind: "flat-lay",
      label: "Flat Lay image",
    });
  }

  for (const generation of input.onModel) {
    if (generation.output_url && isPublicImageUrl(generation.output_url)) {
      images.push({
        id: `on-model:${generation.id}:front`,
        imageUrl: generation.output_url,
        createdAt: generation.created_at,
        kind: "on-model",
        label: "On-Model front image",
      });
    }

    if (
      generation.output_back_url &&
      isPublicImageUrl(generation.output_back_url)
    ) {
      images.push({
        id: `on-model:${generation.id}:back`,
        imageUrl: generation.output_back_url,
        createdAt: generation.created_at,
        kind: "on-model",
        label: "On-Model back image",
      });
    }
  }

  for (const generation of input.imageReference) {
    if (!generation.output_url || !isPublicImageUrl(generation.output_url)) {
      continue;
    }

    images.push({
      id: `image-reference:${generation.id}`,
      imageUrl: generation.output_url,
      createdAt: generation.created_at,
      kind: "image-reference",
      label: "Image Reference image",
    });
  }

  for (const generation of input.virtualTryOn) {
    if (!generation.output_url || !isPublicImageUrl(generation.output_url)) {
      continue;
    }

    images.push({
      id: `virtual-try-on:${generation.id}`,
      imageUrl: generation.output_url,
      createdAt: generation.created_at,
      kind: "virtual-try-on",
      label: "Virtual Try-On image",
    });
  }

  return images.sort((left, right) => {
    const byDate = right.createdAt.localeCompare(left.createdAt);
    if (byDate !== 0) {
      return byDate;
    }
    return left.id.localeCompare(right.id);
  });
}

/**
 * Every completed Flat Lay / On-Model / Image Reference / Virtual Try-On
 * output image (not project covers only), newest first, paginated for the
 * Buffer picker.
 */
export async function listStudioPublishImagesForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<StudioPublishImagesPage> {
  const { limit, offset } = listLibraryGenerationsSchema.parse({
    limit: options.limit ?? STUDIO_PUBLISH_IMAGE_PAGE_SIZE,
    offset: options.offset ?? 0,
  });
  const take = offset + limit;

  const [flatLay, onModel, imageReference, virtualTryOn] = await Promise.all([
    listSourceUpTo(take, (page) =>
      listCompletedFlatLayGenerationsForUser(userId, page),
    ),
    listSourceUpTo(take, (page) =>
      listCompletedOnModelGenerationsForUser(userId, page),
    ),
    listSourceUpTo(take, (page) =>
      listCompletedImageReferenceGenerationsForUser(userId, page),
    ),
    listSourceUpTo(take, (page) =>
      listCompletedVirtualTryOnGenerationsForUser(userId, page),
    ),
  ]);

  const images = toPublishImages({
    flatLay: flatLay.rows,
    onModel: onModel.rows,
    imageReference: imageReference.rows,
    virtualTryOn: virtualTryOn.rows,
  });
  const items = images.slice(offset, offset + limit);
  const hasMore =
    images.length > offset + limit ||
    !flatLay.exhausted ||
    !onModel.exhausted ||
    !imageReference.exhausted ||
    !virtualTryOn.exhausted;

  return { items, hasMore };
}

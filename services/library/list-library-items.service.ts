import "server-only";

import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import type {
  LibraryItem,
  LibraryItemsPage,
} from "@/features/library/types";
import { listCompletedGenerationsForUser } from "@/services/generations/generation.service";
import { listCompletedModelGenerationsForUser } from "@/services/model-generations/model-generation.service";
import { listCompletedReferenceGenerationsForUser } from "@/services/reference-generations/reference-generation.service";

function toTryOnItem(
  generation: Awaited<
    ReturnType<typeof listCompletedGenerationsForUser>
  >["items"][number],
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
  }

  return {
    kind: "try-on",
    id: generation.id,
    created_at: generation.created_at,
    output_url: generation.output_url,
    generation,
  };
}

function toModelItem(
  generation: Awaited<
    ReturnType<typeof listCompletedModelGenerationsForUser>
  >[number],
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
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

function toReferenceItem(
  generation: Awaited<
    ReturnType<typeof listCompletedReferenceGenerationsForUser>
  >[number],
): LibraryItem | null {
  if (!generation.output_url) {
    return null;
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

/**
 * Merges try-on, model, and reference generations into one timeline.
 * Fetches the first (offset + limit + 1) from each table — any item in the
 * global top K must appear in the top K of its own table.
 */
export async function listLibraryItemsForUser(
  userId: string,
  options: { limit?: number; offset?: number },
): Promise<LibraryItemsPage> {
  const { limit, offset } = listLibraryGenerationsSchema.parse(options);
  const take = offset + limit + 1;

  const [tryOnPage, modelRows, referenceRows] = await Promise.all([
    listCompletedGenerationsForUser(userId, { limit: take, offset: 0 }),
    listCompletedModelGenerationsForUser(userId, { limit: take }),
    listCompletedReferenceGenerationsForUser(userId, { limit: take }),
  ]);

  const merged = [
    ...tryOnPage.items.map(toTryOnItem),
    ...modelRows.map(toModelItem),
    ...referenceRows.map(toReferenceItem),
  ]
    .filter((item): item is LibraryItem => item !== null)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );

  const pageSlice = merged.slice(offset, offset + limit + 1);
  const hasMore = pageSlice.length > limit;

  return {
    items: hasMore ? pageSlice.slice(0, limit) : pageSlice,
    hasMore,
  };
}

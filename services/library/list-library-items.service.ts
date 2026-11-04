import "server-only";

import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import type { LibraryItem, LibraryItemsPage } from "@/features/library/types";
import { logServerError } from "@/lib/errors";
import { listCompletedGenerationsForUser } from "@/services/generations/generation.service";
import { listCompletedModelGenerationsForUser } from "@/services/model-generations/model-generation.service";
import { listCompletedCampaignGenerationsForUser } from "@/services/campaign-generations/campaign-generation.service";
import { listCompletedFlatLayGenerationsForUser } from "@/services/flat-lay-generations";
import { listCompletedImageReferenceGenerationsForUser } from "@/services/image-reference-generations";
import { listCompletedOnModelGenerationsForUser } from "@/services/on-model-generations";
import { listCompletedReferenceGenerationsForUser } from "@/services/reference-generations/reference-generation.service";
import {
  toLibraryCampaignItem,
  toLibraryFlatLayItem,
  toLibraryImageReferenceItem,
  toLibraryModelItem,
  toLibraryOnModelItem,
  toLibraryReferenceItem,
  toLibraryTryOnItem,
} from "@/services/library/library-item-view";

/** Matches schema max for public library list endpoints. */
const SOURCE_PAGE_SIZE = 50;

async function collectOffsetPages<T>(
  take: number,
  fetchPage: (limit: number, offset: number) => Promise<T[]>,
): Promise<T[]> {
  const items: T[] = [];
  let offset = 0;

  while (items.length < take) {
    const limit = Math.min(SOURCE_PAGE_SIZE, take - items.length);
    const page = await fetchPage(limit, offset);

    items.push(...page);

    if (page.length < limit) {
      break;
    }

    offset += page.length;
  }

  return items;
}

async function loadLibrarySource<T>(
  label: string,
  load: () => Promise<T[]>,
): Promise<T[]> {
  try {
    return await load();
  } catch (error) {
    logServerError(error, `listLibraryItemsForUser.${label}`);
    return [];
  }
}

/**
 * Merges try-on, model, reference, campaign, image reference, on-model, and flat-lay generations into one timeline.
 * Fetches the first (offset + limit + 1) from each table — any item in the
 * global top K must appear in the top K of its own table.
 *
 * Sources are collected in chunks of 50 so deep infinite-scroll offsets are
 * not blocked by the public list max.
 */
export async function listLibraryItemsForUser(
  userId: string,
  options: { limit?: number; offset?: number },
): Promise<LibraryItemsPage> {
  const { limit, offset } = listLibraryGenerationsSchema.parse(options);
  const take = offset + limit + 1;

  const [
    tryOnRows,
    modelRows,
    referenceRows,
    campaignRows,
    imageReferenceRows,
    onModelRows,
    flatLayRows,
  ] = await Promise.all([
    loadLibrarySource("tryOn", () =>
      collectOffsetPages(take, async (pageLimit, pageOffset) => {
        const page = await listCompletedGenerationsForUser(userId, {
          limit: pageLimit,
          offset: pageOffset,
        });
        return page.items;
      }),
    ),
    loadLibrarySource("model", () =>
      collectOffsetPages(take, (pageLimit, pageOffset) =>
        listCompletedModelGenerationsForUser(userId, {
          limit: pageLimit,
          offset: pageOffset,
        }),
      ),
    ),
    loadLibrarySource("reference", () =>
      collectOffsetPages(take, (pageLimit, pageOffset) =>
        listCompletedReferenceGenerationsForUser(userId, {
          limit: pageLimit,
          offset: pageOffset,
        }),
      ),
    ),
    loadLibrarySource("campaign", () =>
      collectOffsetPages(take, (pageLimit, pageOffset) =>
        listCompletedCampaignGenerationsForUser(userId, {
          limit: pageLimit,
          offset: pageOffset,
        }),
      ),
    ),
    loadLibrarySource("imageReference", () =>
      collectOffsetPages(take, (pageLimit, pageOffset) =>
        listCompletedImageReferenceGenerationsForUser(userId, {
          limit: pageLimit,
          offset: pageOffset,
        }),
      ),
    ),
    loadLibrarySource("onModel", () =>
      collectOffsetPages(take, (pageLimit, pageOffset) =>
        listCompletedOnModelGenerationsForUser(userId, {
          limit: pageLimit,
          offset: pageOffset,
        }),
      ),
    ),
    loadLibrarySource("flatLay", () =>
      collectOffsetPages(take, (pageLimit, pageOffset) =>
        listCompletedFlatLayGenerationsForUser(userId, {
          limit: pageLimit,
          offset: pageOffset,
        }),
      ),
    ),
  ]);

  const merged = [
    ...tryOnRows.map(toLibraryTryOnItem),
    ...modelRows.map(toLibraryModelItem),
    ...referenceRows.map(toLibraryReferenceItem),
    ...campaignRows.map(toLibraryCampaignItem),
    ...imageReferenceRows.map(toLibraryImageReferenceItem),
    ...onModelRows.map(toLibraryOnModelItem),
    ...flatLayRows.map(toLibraryFlatLayItem),
  ]
    .filter((item): item is LibraryItem => item !== null)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  const pageSlice = merged.slice(offset, offset + limit + 1);
  const hasMore = pageSlice.length > limit;

  return {
    items: hasMore ? pageSlice.slice(0, limit) : pageSlice,
    hasMore,
  };
}

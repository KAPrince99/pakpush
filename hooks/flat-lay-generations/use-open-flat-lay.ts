"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { FLAT_LAY_SESSION_TITLE } from "@/features/flat-lay/constants";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import type { FlatLayProductPhoto } from "@/features/flat-lay/types";
import {
  savedProjectName,
  savedStudioPhoto,
} from "@/features/library/lib/saved-studio-photo";
import { toSafeError } from "@/lib/errors";
import { flatLayGenerationKeys } from "@/lib/query/keys";
import { listFlatLayGenerationsByBatchQuery } from "@/server/queries/flat-lay-generations/list-flat-lay-generations-by-batch";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

function productUrlsFromView(view: FlatLayGenerationView): string[] {
  if (view.productImageUrls && view.productImageUrls.length > 0) {
    return view.productImageUrls;
  }

  return [view.topFrontUrl, view.bottomFrontUrl].filter(
    (url): url is string => Boolean(url),
  );
}

function productUrlsFromBatch(views: FlatLayGenerationView[]): string[] {
  const urls: string[] = [];

  for (const view of views) {
    for (const url of productUrlsFromView(view)) {
      if (!urls.includes(url)) {
        urls.push(url);
      }
    }
  }

  return urls;
}

export function useOpenFlatLay() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openFlatLay(view: FlatLayGenerationView) {
    setError(null);
    setIsPreparing(true);

    try {
      let batchViews: FlatLayGenerationView[] = [view];

      if (view.batchId) {
        batchViews = await listFlatLayGenerationsByBatchQuery(view.batchId);
        if (batchViews.length === 0) {
          batchViews = [view];
        }

        queryClient.setQueryData(
          flatLayGenerationKeys.batch(view.batchId),
          batchViews,
        );

        for (const sibling of batchViews) {
          queryClient.setQueryData(
            flatLayGenerationKeys.detail(sibling.id),
            sibling,
          );
        }
      } else {
        queryClient.setQueryData(flatLayGenerationKeys.detail(view.id), view);
      }

      const urls = view.batchId
        ? productUrlsFromBatch(batchViews)
        : productUrlsFromView(view);

      const [photos, projectName] = await Promise.all([
        Promise.all(
          urls.map((url, index) =>
            savedStudioPhoto(url, `product-${index + 1}`),
          ),
        ),
        savedProjectName(view.projectId, FLAT_LAY_SESSION_TITLE),
      ]);

      const productPhotos: FlatLayProductPhoto[] = photos
        .filter((photo): photo is NonNullable<typeof photo> => Boolean(photo))
        .map((photo, index) => ({
          ...photo,
          id: crypto.randomUUID(),
          confirmed: true,
          fileName: photo.fileName || `product-${index + 1}.jpg`,
        }));

      useFlatLayStore.getState().restoreSavedSession({
        productPhotos,
        outputMode: view.outputMode,
        projectId: view.projectId,
        projectName,
        generationId: view.id,
        batchId: view.batchId,
      });
      router.push(APP_ROUTES.flatLay);
    } catch (caught) {
      const safe = toSafeError(caught);
      setError(
        safe.message === "Something went wrong. Please try again."
          ? "Something went wrong opening this in Flat Lay."
          : safe.message,
      );
    } finally {
      setIsPreparing(false);
    }
  }

  return { openFlatLay, isPreparing, error };
}

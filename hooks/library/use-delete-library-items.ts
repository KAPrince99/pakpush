"use client";

import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { deleteCampaignGenerationAction } from "@/actions/campaign-generations/delete-campaign-generation";
import { deleteGenerationAction } from "@/actions/generations/delete-generation";
import { deleteModelGenerationAction } from "@/actions/model-generations/delete-model-generation";
import { deleteFlatLayGenerationAction } from "@/actions/flat-lay-generations/delete-flat-lay-generation";
import { deleteImageReferenceGenerationAction } from "@/actions/image-reference-generations/delete-image-reference-generation";
import { deleteOnModelGenerationAction } from "@/actions/on-model-generations/delete-on-model-generation";
import { deleteReferenceGenerationAction } from "@/actions/reference-generations/delete-reference-generation";
import { deleteVirtualTryOnGenerationAction } from "@/actions/virtual-try-on-generations/delete-virtual-try-on-generation";
import type { LibraryItem } from "@/features/library/types";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import {
  campaignGenerationKeys,
  flatLayGenerationKeys,
  generationKeys,
  libraryKeys,
  modelGenerationKeys,
  imageReferenceGenerationKeys,
  onModelGenerationKeys,
  referenceGenerationKeys,
  virtualTryOnGenerationKeys,
} from "@/lib/query/keys";

async function deleteLibraryItem(item: LibraryItem) {
  const result =
    item.kind === "try-on"
      ? item.virtualTryOn
        ? await deleteVirtualTryOnGenerationAction(item.id)
        : await deleteGenerationAction(item.id)
      : item.kind === "model"
        ? await deleteModelGenerationAction(item.id)
        : item.kind === "reference"
          ? await deleteReferenceGenerationAction(item.id)
          : item.kind === "campaign"
            ? await deleteCampaignGenerationAction(item.id)
            : item.kind === "image-reference"
              ? await deleteImageReferenceGenerationAction(item.id)
              : item.kind === "flat-lay"
                ? await deleteFlatLayGenerationAction(item.id)
                : await deleteOnModelGenerationAction(item.id);

  if (!result.success) {
    throw new Error(result.error.message);
  }

  return item;
}

function removeItemQueries(queryClient: QueryClient, item: LibraryItem) {
  queryClient.removeQueries({
    queryKey: libraryKeys.detail(item.kind, item.id),
  });

  if (item.kind === "try-on") {
    queryClient.removeQueries({
      queryKey: item.virtualTryOn
        ? virtualTryOnGenerationKeys.detail(item.id)
        : generationKeys.detail(item.id),
    });
    return;
  }

  if (item.kind === "model") {
    queryClient.removeQueries({
      queryKey: modelGenerationKeys.detail(item.id),
    });
    return;
  }

  if (item.kind === "reference") {
    queryClient.removeQueries({
      queryKey: referenceGenerationKeys.detail(item.id),
    });
    return;
  }

  if (item.kind === "campaign") {
    queryClient.removeQueries({
      queryKey: campaignGenerationKeys.detail(item.id),
    });
    return;
  }

  if (item.kind === "image-reference") {
    queryClient.removeQueries({
      queryKey: imageReferenceGenerationKeys.detail(item.id),
    });
    return;
  }

  if (item.kind === "flat-lay") {
    queryClient.removeQueries({
      queryKey: flatLayGenerationKeys.detail(item.id),
    });
    if (item.generation.batchId) {
      queryClient.removeQueries({
        queryKey: flatLayGenerationKeys.batch(item.generation.batchId),
      });
    }
    return;
  }

  queryClient.removeQueries({
    queryKey: onModelGenerationKeys.detail(item.id),
  });
}

export function useDeleteLibraryItems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (items: LibraryItem[]) => {
      const results = await Promise.allSettled(items.map(deleteLibraryItem));
      const deleted = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      const failedCount = results.length - deleted.length;

      if (deleted.length === 0) {
        throw new Error("Unable to delete the selected generations.");
      }

      return { deleted, failedCount };
    },
    onSuccess: ({ deleted }) => {
      for (const item of deleted) {
        removeItemQueries(queryClient, item);
      }

      invalidateLibrary(queryClient);
      queryClient.invalidateQueries({ queryKey: generationKeys.library() });
      queryClient.invalidateQueries({ queryKey: generationKeys.list() });
    },
  });
}

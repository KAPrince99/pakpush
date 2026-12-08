"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { VIRTUAL_TRY_ON_SESSION_TITLE } from "@/features/virtual-try-on/constants";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import {
  savedProjectName,
  savedStudioPhoto,
} from "@/features/library/lib/saved-studio-photo";
import { toSafeError } from "@/lib/errors";
import { virtualTryOnGenerationKeys } from "@/lib/query/keys";
import type { VirtualTryOnGenerationView } from "@/types/virtual-try-on-generation";

export function useOpenVirtualTryOn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openVirtualTryOn(view: VirtualTryOnGenerationView) {
    setError(null);
    setIsPreparing(true);

    try {
      queryClient.setQueryData(
        virtualTryOnGenerationKeys.detail(view.id),
        view,
      );

      if (!view.modelImageUrl || !view.productSource) {
        throw new Error("This generation has no photos to open.");
      }

      const [personPhoto, uploadedProduct, projectName] = await Promise.all([
        savedStudioPhoto(view.modelImageUrl, "photo"),
        view.productSource === "upload" && view.productImageUrl
          ? savedStudioPhoto(view.productImageUrl, "glasses")
          : Promise.resolve(null),
        savedProjectName(view.projectId, VIRTUAL_TRY_ON_SESSION_TITLE),
      ]);

      useVirtualTryOnStore.getState().restoreSavedSession({
        personPhoto,
        selectedProductId:
          view.productSource === "preset" ? view.productRef : null,
        uploadedProduct,
        projectId: view.projectId,
        projectName,
        generationId: view.id,
      });
      router.push(APP_ROUTES.studio);
    } catch (caught) {
      const safe = toSafeError(caught);
      setError(
        safe.message === "Something went wrong. Please try again."
          ? "Something went wrong opening this in Virtual Try-On."
          : safe.message,
      );
    } finally {
      setIsPreparing(false);
    }
  }

  return { openVirtualTryOn, isPreparing, error };
}

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { IMAGE_REFERENCE_SESSION_TITLE } from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import {
  savedProjectName,
  savedStudioPhoto,
} from "@/features/library/lib/saved-studio-photo";
import { toSafeError } from "@/lib/errors";
import { imageReferenceGenerationKeys } from "@/lib/query/keys";
import type { ImageReferenceGenerationView } from "@/types/image-reference-generation";

export function useOpenImageReference() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openImageReference(view: ImageReferenceGenerationView) {
    setError(null);
    setIsPreparing(true);

    try {
      queryClient.setQueryData(
        imageReferenceGenerationKeys.detail(view.id),
        view,
      );

      if (!view.referenceImageUrl) {
        throw new Error("This generation has no photos to open.");
      }

      const [
        reference,
        uploadedModel,
        topFront,
        topBack,
        bottomFront,
        bottomBack,
        projectName,
      ] = await Promise.all([
        savedStudioPhoto(view.referenceImageUrl, "reference"),
        view.modelSource === "upload" && view.modelImageUrl
          ? savedStudioPhoto(view.modelImageUrl, "model")
          : Promise.resolve(null),
        view.topFrontUrl
          ? savedStudioPhoto(view.topFrontUrl, "top-front")
          : Promise.resolve(null),
        view.topBackUrl
          ? savedStudioPhoto(view.topBackUrl, "top-back")
          : Promise.resolve(null),
        view.bottomFrontUrl
          ? savedStudioPhoto(view.bottomFrontUrl, "bottom-front")
          : Promise.resolve(null),
        view.bottomBackUrl
          ? savedStudioPhoto(view.bottomBackUrl, "bottom-back")
          : Promise.resolve(null),
        savedProjectName(view.projectId, IMAGE_REFERENCE_SESSION_TITLE),
      ]);

      useImageReferenceStore.getState().restoreSavedSession({
        reference,
        selectedModelId: view.modelSource === "preset" ? view.modelRef : null,
        uploadedModel,
        top: {
          front: topFront ? { ...topFront, confirmed: true } : null,
          back: topBack,
        },
        bottom: {
          front: bottomFront ? { ...bottomFront, confirmed: true } : null,
          back: bottomBack,
        },
        projectId: view.projectId,
        projectName,
        generationId: view.id,
      });
      router.push(APP_ROUTES.imageReference);
    } catch (caught) {
      const safe = toSafeError(caught);
      setError(
        safe.message === "Something went wrong. Please try again."
          ? "Something went wrong opening this in Image Reference."
          : safe.message,
      );
    } finally {
      setIsPreparing(false);
    }
  }

  return { openImageReference, isPreparing, error };
}

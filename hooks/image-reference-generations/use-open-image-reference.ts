"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { IMAGE_REFERENCE_SESSION_TITLE } from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import {
  savedProjectName,
  savedStudioPhoto,
} from "@/features/library/lib/saved-studio-photo";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

export function useOpenImageReference() {
  const router = useRouter();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openImageReference(generation: ImageReferenceGeneration) {
    setError(null);
    setIsPreparing(true);

    try {
      if (!generation.reference_image_url) {
        throw new Error("This generation has no photos to open.");
      }

      const [reference, uploadedModel, topFront, topBack, bottomFront, bottomBack, projectName] =
        await Promise.all([
          savedStudioPhoto(generation.reference_image_url, "reference"),
          generation.model_source === "upload" && generation.model_image_url
            ? savedStudioPhoto(generation.model_image_url, "model")
            : Promise.resolve(null),
          generation.top_front_url
            ? savedStudioPhoto(generation.top_front_url, "top-front")
            : Promise.resolve(null),
          generation.top_back_url
            ? savedStudioPhoto(generation.top_back_url, "top-back")
            : Promise.resolve(null),
          generation.bottom_front_url
            ? savedStudioPhoto(generation.bottom_front_url, "bottom-front")
            : Promise.resolve(null),
          generation.bottom_back_url
            ? savedStudioPhoto(generation.bottom_back_url, "bottom-back")
            : Promise.resolve(null),
          savedProjectName(generation.project_id, IMAGE_REFERENCE_SESSION_TITLE),
        ]);

      useImageReferenceStore.getState().restoreSavedSession({
        reference,
        selectedModelId:
          generation.model_source === "preset" ? generation.model_ref : null,
        uploadedModel,
        top: {
          front: topFront ? { ...topFront, confirmed: true } : null,
          back: topBack,
        },
        bottom: {
          front: bottomFront ? { ...bottomFront, confirmed: true } : null,
          back: bottomBack,
        },
        outputUrl: generation.output_url,
        projectId: generation.project_id,
        projectName,
        generationId: generation.id,
      });
      router.push(APP_ROUTES.imageReference);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong opening this in Image Reference.",
      );
      setIsPreparing(false);
    }
  }

  return { openImageReference, isPreparing, error };
}

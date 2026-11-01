"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { ON_MODEL_SESSION_TITLE } from "@/features/on-model/constants";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import {
  savedProjectName,
  savedStudioPhoto,
} from "@/features/library/lib/saved-studio-photo";
import type { OnModelGeneration } from "@/types/on-model-generation";

export function useOpenOnModel() {
  const router = useRouter();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openOnModel(generation: OnModelGeneration) {
    setError(null);
    setIsPreparing(true);

    try {
      const [uploadedModel, topFront, topBack, bottomFront, bottomBack, projectName] =
        await Promise.all([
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
          savedProjectName(generation.project_id, ON_MODEL_SESSION_TITLE),
        ]);

      useOnModelStore.getState().restoreSavedSession({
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
        outputBackUrl: generation.output_back_url,
        outputChoice: generation.output_choice,
        projectId: generation.project_id,
        projectName,
        generationId: generation.id,
      });
      router.push(APP_ROUTES.onModel);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong opening this in On-Model.",
      );
      setIsPreparing(false);
    }
  }

  return { openOnModel, isPreparing, error };
}

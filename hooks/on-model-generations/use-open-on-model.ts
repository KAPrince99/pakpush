"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { ON_MODEL_SESSION_TITLE } from "@/features/on-model/constants";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import {
  savedProjectName,
  savedStudioPhoto,
} from "@/features/library/lib/saved-studio-photo";
import { toSafeError } from "@/lib/errors";
import { onModelGenerationKeys } from "@/lib/query/keys";
import type { OnModelGenerationView } from "@/types/on-model-generation";

export function useOpenOnModel() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openOnModel(view: OnModelGenerationView) {
    setError(null);
    setIsPreparing(true);

    try {
      queryClient.setQueryData(onModelGenerationKeys.detail(view.id), view);

      const [
        uploadedModel,
        topFront,
        topBack,
        bottomFront,
        bottomBack,
        projectName,
      ] = await Promise.all([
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
        savedProjectName(view.projectId, ON_MODEL_SESSION_TITLE),
      ]);

      useOnModelStore.getState().restoreSavedSession({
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
        outputChoice: view.outputChoice,
        projectId: view.projectId,
        projectName,
        generationId: view.id,
      });
      router.push(APP_ROUTES.onModel);
    } catch (caught) {
      const safe = toSafeError(caught);
      setError(
        safe.message === "Something went wrong. Please try again."
          ? "Something went wrong opening this in On-Model."
          : safe.message,
      );
    } finally {
      setIsPreparing(false);
    }
  }

  return { openOnModel, isPreparing, error };
}

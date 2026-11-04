"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { FLAT_LAY_SESSION_TITLE } from "@/features/flat-lay/constants";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import {
  savedProjectName,
  savedStudioPhoto,
} from "@/features/library/lib/saved-studio-photo";
import { toSafeError } from "@/lib/errors";
import { flatLayGenerationKeys } from "@/lib/query/keys";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export function useOpenFlatLay() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openFlatLay(view: FlatLayGenerationView) {
    setError(null);
    setIsPreparing(true);

    try {
      queryClient.setQueryData(flatLayGenerationKeys.detail(view.id), view);

      const [topFront, topBack, bottomFront, bottomBack, projectName] =
        await Promise.all([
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
          savedProjectName(view.projectId, FLAT_LAY_SESSION_TITLE),
        ]);

      useFlatLayStore.getState().restoreSavedSession({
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

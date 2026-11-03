"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { FLAT_LAY_SESSION_TITLE } from "@/features/flat-lay/constants";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import {
  savedProjectName,
  savedStudioPhoto,
} from "@/features/library/lib/saved-studio-photo";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

export function useOpenFlatLay() {
  const router = useRouter();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openFlatLay(generation: FlatLayGeneration) {
    setError(null);
    setIsPreparing(true);

    try {
      const [topFront, topBack, bottomFront, bottomBack, projectName] =
        await Promise.all([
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
          savedProjectName(generation.project_id, FLAT_LAY_SESSION_TITLE),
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
        outputUrl: generation.output_url,
        projectId: generation.project_id,
        projectName,
        generationId: generation.id,
      });
      router.push(APP_ROUTES.flatLay);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong opening this in Flat Lay.",
      );
      setIsPreparing(false);
    }
  }

  return { openFlatLay, isPreparing, error };
}

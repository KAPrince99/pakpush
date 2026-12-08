"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { savedStudioPhoto } from "@/features/library/lib/saved-studio-photo";
import { VIRTUAL_TRY_ON_SESSION_TITLE } from "@/features/virtual-try-on/constants";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { toSafeError } from "@/lib/errors";
import type { GenerationView } from "@/types/generation";

/**
 * Opens a legacy `generations` try-on row into the rebuilt Virtual Try-On studio.
 * Does not attach activeGenerationId (old rows are not on virtual_try_on_generations).
 */
export function useOpenInStudio() {
  const router = useRouter();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openInStudio(generation: GenerationView) {
    setError(null);
    setIsPreparing(true);

    try {
      const [personPhoto, uploadedProduct] = await Promise.all([
        savedStudioPhoto(generation.modelImageUrl, "photo"),
        generation.productImageUrl
          ? savedStudioPhoto(generation.productImageUrl, "glasses")
          : Promise.resolve(null),
      ]);

      const store = useVirtualTryOnStore.getState();
      store.resetSession();
      store.setPersonPhoto(personPhoto);

      if (uploadedProduct) {
        store.setUploadedProduct(uploadedProduct);
      } else if (generation.productRef) {
        store.setSelectedProductId(generation.productRef);
      }

      store.setProjectName(VIRTUAL_TRY_ON_SESSION_TITLE);
      store.setProjectId(null);
      store.setActiveGenerationId(null);
      store.setEditorPanel("settings");

      router.push(APP_ROUTES.studio);
    } catch (caught) {
      const safe = toSafeError(caught);
      setError(
        safe.message === "Something went wrong. Please try again."
          ? "Something went wrong opening this in the Studio."
          : safe.message,
      );
    } finally {
      setIsPreparing(false);
    }
  }

  return { openInStudio, isPreparing, error };
}

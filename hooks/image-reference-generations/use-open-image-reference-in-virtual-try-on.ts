"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { savedStudioPhoto } from "@/features/library/lib/saved-studio-photo";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { toSafeError } from "@/lib/errors";

/**
 * Opens Virtual Try-On with an Image Reference result as the person photo.
 * Glasses stay empty so the user chooses them in /studio.
 */
export function useOpenImageReferenceInVirtualTryOn() {
  const router = useRouter();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openInVirtualTryOn(resultUrl: string | null | undefined) {
    setError(null);

    const url = resultUrl?.trim();
    if (!url) {
      setError("Generate an Image Reference result first.");
      return;
    }

    setIsPreparing(true);

    try {
      const personPhoto = await savedStudioPhoto(url, "photo");
      const store = useVirtualTryOnStore.getState();
      store.resetSession();
      store.setPersonPhoto(personPhoto);
      store.clearSelectedProduct();
      store.setActiveGenerationId(null);
      store.setEditorPanel("settings");
      router.push(APP_ROUTES.studio);
    } catch (caught) {
      const safe = toSafeError(caught);
      setError(
        safe.message === "Something went wrong. Please try again."
          ? "Something went wrong opening Virtual Try-On."
          : safe.message,
      );
    } finally {
      setIsPreparing(false);
    }
  }

  return { openInVirtualTryOn, isPreparing, error };
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { useStudioStore } from "@/features/studio/store/studio-store";
import type { Generation } from "@/types/generation";

function fileNameFromUrl(url: string): string {
  const withoutQuery = url.split("?")[0];
  const last = withoutQuery.split("/").pop();

  return last && last.length > 0 ? last : "model";
}

async function urlToFile(url: string): Promise<File> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Unable to load the model image.");
  }

  const blob = await response.blob();
  const mimeType = blob.type || "image/jpeg";

  return new File([blob], fileNameFromUrl(url), { type: mimeType });
}

export function useOpenInStudio() {
  const router = useRouter();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setSelectedProductId = useStudioStore(
    (state) => state.setSelectedProductId,
  );
  const setUploadedProduct = useStudioStore((state) => state.setUploadedProduct);
  const setSelectedModelId = useStudioStore(
    (state) => state.setSelectedModelId,
  );
  const setUploadedModel = useStudioStore((state) => state.setUploadedModel);
  const setUploadedClothing = useStudioStore(
    (state) => state.setUploadedClothing,
  );
  const clearUploadedClothing = useStudioStore(
    (state) => state.clearUploadedClothing,
  );
  const setActiveStep = useStudioStore((state) => state.setActiveStep);
  const setActiveGenerationId = useStudioStore(
    (state) => state.setActiveGenerationId,
  );

  async function openInStudio(generation: Generation) {
    setError(null);
    setIsPreparing(true);

    try {
      if (generation.model_source === "upload") {
        const file = await urlToFile(generation.model_image_url);

        setUploadedModel({
          file,
          previewUrl: generation.model_image_url,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
        });
      } else {
        setSelectedModelId(generation.model_ref);
      }

      if (generation.product_image_url) {
        const productFile = await urlToFile(generation.product_image_url);
        setUploadedProduct({
          file: productFile,
          previewUrl: generation.product_image_url,
          fileName: productFile.name,
          fileSize: productFile.size,
          mimeType: productFile.type,
        });
      } else {
        setSelectedProductId(generation.product_ref);
      }

      if (generation.clothing_image_url) {
        const clothingFile = await urlToFile(generation.clothing_image_url);
        setUploadedClothing({
          file: clothingFile,
          previewUrl: generation.clothing_image_url,
          fileName: clothingFile.name,
          fileSize: clothingFile.size,
          mimeType: clothingFile.type,
          confirmedTop: true,
        });
      } else {
        clearUploadedClothing();
      }

      setActiveGenerationId(null);
      setActiveStep("generate");

      router.push(APP_ROUTES.studio);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong opening this in the Studio.",
      );
      setIsPreparing(false);
    }
  }

  return { openInStudio, isPreparing, error };
}

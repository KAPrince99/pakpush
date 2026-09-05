"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import type { ReferenceGeneration } from "@/types/reference-generation";

function fileNameFromUrl(url: string, fallback: string): string {
  const withoutQuery = url.split("?")[0];
  const last = withoutQuery.split("/").pop();

  return last && last.length > 0 ? last : fallback;
}

async function urlToFile(url: string, fallbackName: string): Promise<File> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Unable to load the saved images.");
  }

  const blob = await response.blob();
  const mimeType = blob.type || "image/jpeg";

  return new File([blob], fileNameFromUrl(url, fallbackName), { type: mimeType });
}

export function useOpenInReference() {
  const router = useRouter();
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setReference = useReferenceStore((state) => state.setReference);
  const setSelectedProductId = useReferenceStore(
    (state) => state.setSelectedProductId,
  );
  const setUploadedProduct = useReferenceStore(
    (state) => state.setUploadedProduct,
  );
  const setSelectedModelId = useReferenceStore(
    (state) => state.setSelectedModelId,
  );
  const setUploadedModel = useReferenceStore((state) => state.setUploadedModel);
  const setUploadedClothing = useReferenceStore(
    (state) => state.setUploadedClothing,
  );
  const clearUploadedClothing = useReferenceStore(
    (state) => state.clearUploadedClothing,
  );
  const setActiveStep = useReferenceStore((state) => state.setActiveStep);
  const setActiveGenerationId = useReferenceStore(
    (state) => state.setActiveGenerationId,
  );
  const setChangePrompt = useReferenceStore((state) => state.setChangePrompt);

  async function openInReference(generation: ReferenceGeneration) {
    setError(null);
    setIsPreparing(true);

    try {
      const referenceFile = await urlToFile(
        generation.reference_image_url,
        "reference",
      );

      setReference({
        file: referenceFile,
        previewUrl: generation.reference_image_url,
        fileName: referenceFile.name,
        fileSize: referenceFile.size,
        mimeType: referenceFile.type,
      });

      if (generation.model_source === "upload") {
        const modelFile = await urlToFile(generation.model_image_url, "model");
        setUploadedModel({
          file: modelFile,
          previewUrl: generation.model_image_url,
          fileName: modelFile.name,
          fileSize: modelFile.size,
          mimeType: modelFile.type,
        });
      } else {
        setSelectedModelId(generation.model_ref);
      }

      if (generation.product_image_url) {
        const productFile = await urlToFile(
          generation.product_image_url,
          "glasses",
        );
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
        const clothingFile = await urlToFile(
          generation.clothing_image_url,
          "top",
        );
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

      setChangePrompt(generation.user_prompt ?? "");
      setActiveGenerationId(null);
      setActiveStep("generate");

      router.push(APP_ROUTES.reference);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong opening this in Reference.",
      );
      setIsPreparing(false);
    }
  }

  return { openInReference, isPreparing, error };
}

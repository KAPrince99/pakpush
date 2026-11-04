"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/features/auth/constants";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import type { ReferenceGenerationView } from "@/types/reference-generation";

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

  async function openInReference(generation: ReferenceGenerationView) {
    setError(null);
    setIsPreparing(true);

    try {
      const referenceFile = await urlToFile(
        generation.referenceImageUrl,
        "reference",
      );

      setReference({
        file: referenceFile,
        previewUrl: generation.referenceImageUrl,
        fileName: referenceFile.name,
        fileSize: referenceFile.size,
        mimeType: referenceFile.type,
      });

      if (generation.modelSource === "upload") {
        const modelFile = await urlToFile(generation.modelImageUrl, "model");
        setUploadedModel({
          file: modelFile,
          previewUrl: generation.modelImageUrl,
          fileName: modelFile.name,
          fileSize: modelFile.size,
          mimeType: modelFile.type,
        });
      } else {
        setSelectedModelId(generation.modelRef);
      }

      if (generation.productImageUrl) {
        const productFile = await urlToFile(
          generation.productImageUrl,
          "glasses",
        );
        setUploadedProduct({
          file: productFile,
          previewUrl: generation.productImageUrl,
          fileName: productFile.name,
          fileSize: productFile.size,
          mimeType: productFile.type,
        });
      } else {
        setSelectedProductId(generation.productRef);
      }

      if (generation.clothingImageUrl) {
        const clothingFile = await urlToFile(
          generation.clothingImageUrl,
          "top",
        );
        setUploadedClothing({
          file: clothingFile,
          previewUrl: generation.clothingImageUrl,
          fileName: clothingFile.name,
          fileSize: clothingFile.size,
          mimeType: clothingFile.type,
          confirmedTop: true,
        });
      } else {
        clearUploadedClothing();
      }

      setChangePrompt(generation.userPrompt ?? "");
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

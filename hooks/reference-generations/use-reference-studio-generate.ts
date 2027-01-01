"use client";

import { useCreateReferenceGeneration } from "@/hooks/reference-generations/use-create-reference-generation";
import { useReferenceGeneration } from "@/hooks/reference-generations/use-reference-generation";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { isGenerationActive } from "@/features/generations/utils";
import {
  selectCanGenerate,
  useReferenceStore,
} from "@/features/reference/store/reference-store";
import type { CreateReferenceGenerationActionInput } from "@/schemas/reference/reference-generation.schema";

export function useReferenceStudioGenerate() {
  const canGenerate = useReferenceStore(selectCanGenerate);
  const reference = useReferenceStore((state) => state.reference);
  const selectedProductId = useReferenceStore(
    (state) => state.selectedProductId,
  );
  const uploadedProduct = useReferenceStore((state) => state.uploadedProduct);
  const selectedModelId = useReferenceStore((state) => state.selectedModelId);
  const uploadedModel = useReferenceStore((state) => state.uploadedModel);
  const uploadedClothing = useReferenceStore((state) => state.uploadedClothing);
  const changePrompt = useReferenceStore((state) => state.changePrompt);
  const activeGenerationId = useReferenceStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useReferenceStore(
    (state) => state.setActiveGenerationId,
  );

  const createGeneration = useCreateReferenceGeneration();
  const { data: activeGeneration } = useReferenceGeneration(activeGenerationId);
  useInvalidateUsageOnSettle(activeGenerationId, activeGeneration?.status);
  useInvalidateLibraryOnSettle(activeGenerationId, activeGeneration?.status);

  const isGenerating =
    createGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const canStart = canGenerate && !isGenerating;
  const userPrompt = changePrompt.trim() || undefined;

  function startGeneration() {
    if (!canStart || !reference) {
      return;
    }

    const productInput = uploadedProduct
      ? {
          productSource: "upload" as const,
          productFile: uploadedProduct.file,
        }
      : selectedProductId
        ? {
            productSource: "preset" as const,
            productRef: selectedProductId,
          }
        : null;

    if (!productInput) {
      return;
    }

    const clothingInput = uploadedClothing?.confirmedTop
      ? { clothingFile: uploadedClothing.file }
      : {};

    let input: CreateReferenceGenerationActionInput | null = null;

    if (uploadedModel) {
      input = {
        referenceFile: reference.file,
        ...productInput,
        modelSource: "upload",
        modelFile: uploadedModel.file,
        userPrompt,
        ...clothingInput,
      };
    } else if (selectedModelId) {
      input = {
        referenceFile: reference.file,
        ...productInput,
        modelSource: "preset",
        modelRef: selectedModelId,
        userPrompt,
        ...clothingInput,
      };
    }

    if (!input) {
      return;
    }

    createGeneration.mutate(input, {
      onSuccess: (generation) => {
        setActiveGenerationId(generation.id);
      },
    });
  }

  return {
    activeGeneration,
    activeGenerationId,
    canStart,
    error: createGeneration.error,
    isGenerating,
    regenerate: startGeneration,
    startGeneration,
  };
}

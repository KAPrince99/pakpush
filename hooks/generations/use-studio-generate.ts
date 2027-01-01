"use client";

import { useCreateGeneration } from "@/hooks/generations/use-create-generation";
import { useGeneration } from "@/hooks/generations/use-generation";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { isGenerationActive } from "@/features/generations/utils";
import {
  selectCanGenerate,
  useStudioStore,
} from "@/features/studio/store/studio-store";
import type { CreateGenerationActionInput } from "@/schemas/generations/generation.schema";

export function useStudioGenerate() {
  const canGenerate = useStudioStore(selectCanGenerate);
  const selectedProductId = useStudioStore((state) => state.selectedProductId);
  const uploadedProduct = useStudioStore((state) => state.uploadedProduct);
  const selectedModelId = useStudioStore((state) => state.selectedModelId);
  const uploadedModel = useStudioStore((state) => state.uploadedModel);
  const uploadedClothing = useStudioStore((state) => state.uploadedClothing);
  const activeGenerationId = useStudioStore((state) => state.activeGenerationId);
  const setActiveGenerationId = useStudioStore(
    (state) => state.setActiveGenerationId,
  );

  const createGeneration = useCreateGeneration();
  const { data: activeGeneration } = useGeneration(activeGenerationId);
  useInvalidateUsageOnSettle(activeGenerationId, activeGeneration?.status);
  useInvalidateLibraryOnSettle(activeGenerationId, activeGeneration?.status);

  const isGenerating =
    createGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const canStart = canGenerate && !isGenerating;

  function startGeneration() {
    if (!canStart) {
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

    let input: CreateGenerationActionInput | null = null;

    if (uploadedModel) {
      input = {
        ...productInput,
        modelSource: "upload",
        modelFile: uploadedModel.file,
        ...clothingInput,
      };
    } else if (selectedModelId) {
      input = {
        ...productInput,
        modelSource: "preset",
        modelRef: selectedModelId,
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
    /** Same as startGeneration — creates a new run with the current selections. */
    regenerate: startGeneration,
    startGeneration,
  };
}

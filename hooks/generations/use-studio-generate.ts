"use client";

import { useCreateGeneration } from "@/hooks/generations/use-create-generation";
import { useGeneration } from "@/hooks/generations/use-generation";
import { isGenerationActive } from "@/features/generations/utils";
import {
  selectCanGenerate,
  useStudioStore,
} from "@/features/studio/store/studio-store";

export function useStudioGenerate() {
  const canGenerate = useStudioStore(selectCanGenerate);
  const selectedProductId = useStudioStore((state) => state.selectedProductId);
  const selectedModelId = useStudioStore((state) => state.selectedModelId);
  const uploadedModel = useStudioStore((state) => state.uploadedModel);
  const activeGenerationId = useStudioStore((state) => state.activeGenerationId);
  const setActiveGenerationId = useStudioStore(
    (state) => state.setActiveGenerationId,
  );

  const createGeneration = useCreateGeneration();
  const { data: activeGeneration } = useGeneration(activeGenerationId);

  const isGenerating =
    createGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const canStart = canGenerate && !isGenerating;

  function startGeneration() {
    if (!canStart || !selectedProductId) {
      return;
    }

    if (uploadedModel) {
      createGeneration.mutate(
        {
          productRef: selectedProductId,
          modelSource: "upload",
          modelFile: uploadedModel.file,
        },
        {
          onSuccess: (generation) => {
            setActiveGenerationId(generation.id);
          },
        },
      );
      return;
    }

    if (selectedModelId) {
      createGeneration.mutate(
        {
          productRef: selectedProductId,
          modelSource: "preset",
          modelRef: selectedModelId,
        },
        {
          onSuccess: (generation) => {
            setActiveGenerationId(generation.id);
          },
        },
      );
    }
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

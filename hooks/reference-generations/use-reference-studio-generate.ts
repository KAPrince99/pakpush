"use client";

import { useCreateReferenceGeneration } from "@/hooks/reference-generations/use-create-reference-generation";
import { useReferenceGeneration } from "@/hooks/reference-generations/use-reference-generation";
import { isGenerationActive } from "@/features/generations/utils";
import {
  selectCanGenerate,
  useReferenceStore,
} from "@/features/reference/store/reference-store";

export function useReferenceStudioGenerate() {
  const canGenerate = useReferenceStore(selectCanGenerate);
  const reference = useReferenceStore((state) => state.reference);
  const selectedProductId = useReferenceStore(
    (state) => state.selectedProductId,
  );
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

  const isGenerating =
    createGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const canStart = canGenerate && !isGenerating;
  const userPrompt = changePrompt.trim() || undefined;

  function startGeneration() {
    if (!canStart || !selectedProductId || !reference) {
      return;
    }

    if (uploadedModel) {
      createGeneration.mutate(
        {
          referenceFile: reference.file,
          productRef: selectedProductId,
          modelSource: "upload",
          modelFile: uploadedModel.file,
          userPrompt,
          ...(uploadedClothing?.confirmedTop
            ? { clothingFile: uploadedClothing.file }
            : {}),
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
          referenceFile: reference.file,
          productRef: selectedProductId,
          modelSource: "preset",
          modelRef: selectedModelId,
          userPrompt,
          ...(uploadedClothing?.confirmedTop
            ? { clothingFile: uploadedClothing.file }
            : {}),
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
    regenerate: startGeneration,
    startGeneration,
  };
}

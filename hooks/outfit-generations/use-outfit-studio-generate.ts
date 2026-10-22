"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateOutfitGeneration } from "@/hooks/outfit-generations/use-create-outfit-generation";
import { useOutfitGeneration } from "@/hooks/outfit-generations/use-outfit-generation";
import { useRetryOutfitGeneration } from "@/hooks/outfit-generations/use-retry-outfit-generation";
import { isGenerationActive } from "@/features/generations/utils";
import { OUTFIT_MODEL_IDS } from "@/features/outfit-reference/constants";
import {
  selectCanGenerate,
  useOutfitReferenceStore,
} from "@/features/outfit-reference/store/outfit-reference-store";
import { libraryKeys } from "@/lib/query/keys";
import type { CreateOutfitGenerationActionInput } from "@/schemas/outfit/outfit-generation.schema";

function isOutfitModelId(
  id: string,
): id is NonNullable<CreateOutfitGenerationActionInput["modelRef"]> {
  return (OUTFIT_MODEL_IDS as readonly string[]).includes(id);
}

export function useOutfitStudioGenerate() {
  const queryClient = useQueryClient();
  const canGenerate = useOutfitReferenceStore(selectCanGenerate);
  const reference = useOutfitReferenceStore((state) => state.reference);
  const selectedModelId = useOutfitReferenceStore(
    (state) => state.selectedModelId,
  );
  const uploadedModel = useOutfitReferenceStore((state) => state.uploadedModel);
  const top = useOutfitReferenceStore((state) => state.top);
  const bottom = useOutfitReferenceStore((state) => state.bottom);
  const activeGenerationId = useOutfitReferenceStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useOutfitReferenceStore(
    (state) => state.setActiveGenerationId,
  );
  const setView = useOutfitReferenceStore((state) => state.setView);

  const createGeneration = useCreateOutfitGeneration();
  const retryGeneration = useRetryOutfitGeneration();
  const { data: activeGeneration } = useOutfitGeneration(activeGenerationId);

  const isGenerating =
    createGeneration.isPending ||
    retryGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const failedUpload = activeGeneration?.error_code === "upload";
  const canRetryFailedJob =
    activeGeneration?.status === "failed" &&
    !isGenerating &&
    (failedUpload ? canGenerate : true);

  const canStart = isGenerating
    ? false
    : activeGeneration?.status === "failed"
      ? canRetryFailedJob
      : canGenerate;

  useEffect(() => {
    if (activeGeneration?.status === "completed") {
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
    }
  }, [activeGeneration?.status, queryClient]);

  function packInput(): CreateOutfitGenerationActionInput | null {
    if (!reference) {
      return null;
    }

    const garmentFiles = {
      ...(top.front?.confirmed ? { topFrontFile: top.front.file } : {}),
      ...(top.front?.confirmed && top.back ? { topBackFile: top.back.file } : {}),
      ...(bottom.front?.confirmed
        ? { bottomFrontFile: bottom.front.file }
        : {}),
      ...(bottom.front?.confirmed && bottom.back
        ? { bottomBackFile: bottom.back.file }
        : {}),
    };

    if (uploadedModel) {
      return {
        referenceFile: reference.file,
        modelSource: "upload",
        modelFile: uploadedModel.file,
        ...garmentFiles,
      };
    }

    if (selectedModelId && isOutfitModelId(selectedModelId)) {
      return {
        referenceFile: reference.file,
        modelSource: "preset",
        modelRef: selectedModelId,
        ...garmentFiles,
      };
    }

    return {
      referenceFile: reference.file,
      modelSource: "none",
      ...garmentFiles,
    };
  }

  function startGeneration() {
    if (!canStart) {
      return;
    }

    const input = packInput();

    if (!input) {
      return;
    }

    setView("results");
    createGeneration.mutate(input, {
      onSuccess: (generation) => {
        setActiveGenerationId(generation.id);
      },
    });
  }

  function retryActiveGeneration() {
    if (!canStart || !activeGeneration || activeGeneration.status !== "failed") {
      return;
    }

    setView("results");

    if (activeGeneration.error_code === "upload") {
      startGeneration();
      return;
    }

    retryGeneration.mutate(activeGeneration.id);
  }

  return {
    activeGeneration,
    activeGenerationId,
    canStart,
    error: createGeneration.error ?? retryGeneration.error,
    isGenerating,
    isStarting: createGeneration.isPending || retryGeneration.isPending,
    retryActiveGeneration,
    startGeneration,
  };
}

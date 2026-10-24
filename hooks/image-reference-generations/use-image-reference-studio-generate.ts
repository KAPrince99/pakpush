"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateImageReferenceGeneration } from "@/hooks/image-reference-generations/use-create-image-reference-generation";
import { useImageReferenceGeneration } from "@/hooks/image-reference-generations/use-image-reference-generation";
import { useRetryImageReferenceGeneration } from "@/hooks/image-reference-generations/use-retry-image-reference-generation";
import { isGenerationActive } from "@/features/generations/utils";
import {
  IMAGE_REFERENCE_MODEL_IDS,
  IMAGE_REFERENCE_SESSION_TITLE,
} from "@/features/image-reference/constants";
import {
  selectCanGenerate,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import { libraryKeys } from "@/lib/query/keys";
import type { CreateImageReferenceGenerationActionInput } from "@/schemas/image-reference/image-reference-generation.schema";

function isImageReferenceModelId(
  id: string,
): id is NonNullable<CreateImageReferenceGenerationActionInput["modelRef"]> {
  return (IMAGE_REFERENCE_MODEL_IDS as readonly string[]).includes(id);
}

export function useImageReferenceStudioGenerate() {
  const queryClient = useQueryClient();
  const canGenerate = useImageReferenceStore(selectCanGenerate);
  const reference = useImageReferenceStore((state) => state.reference);
  const selectedModelId = useImageReferenceStore(
    (state) => state.selectedModelId,
  );
  const uploadedModel = useImageReferenceStore((state) => state.uploadedModel);
  const top = useImageReferenceStore((state) => state.top);
  const bottom = useImageReferenceStore((state) => state.bottom);
  const activeGenerationId = useImageReferenceStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useImageReferenceStore(
    (state) => state.setActiveGenerationId,
  );
  const projectName = useImageReferenceStore((state) => state.projectName);
  const projectId = useImageReferenceStore((state) => state.projectId);
  const setProjectId = useImageReferenceStore((state) => state.setProjectId);
  const setView = useImageReferenceStore((state) => state.setView);

  const createGeneration = useCreateImageReferenceGeneration();
  const retryGeneration = useRetryImageReferenceGeneration();
  const { data: activeGeneration } = useImageReferenceGeneration(activeGenerationId);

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

  function packInput(): CreateImageReferenceGenerationActionInput | null {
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
    const project = {
      projectName: projectName.trim() || IMAGE_REFERENCE_SESSION_TITLE,
      ...(projectId ? { projectId } : {}),
    };

    if (uploadedModel) {
      return {
        referenceFile: reference.file,
        modelSource: "upload",
        modelFile: uploadedModel.file,
        ...garmentFiles,
        ...project,
      };
    }

    if (selectedModelId && isImageReferenceModelId(selectedModelId)) {
      return {
        referenceFile: reference.file,
        modelSource: "preset",
        modelRef: selectedModelId,
        ...garmentFiles,
        ...project,
      };
    }

    return {
      referenceFile: reference.file,
      modelSource: "none",
      ...garmentFiles,
      ...project,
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
        if (generation.project_id) {
          setProjectId(generation.project_id);
        }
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

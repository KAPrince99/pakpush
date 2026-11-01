"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateOnModelGeneration } from "@/hooks/on-model-generations/use-create-on-model-generation";
import { useOnModelGeneration } from "@/hooks/on-model-generations/use-on-model-generation";
import { useRetryOnModelGeneration } from "@/hooks/on-model-generations/use-retry-on-model-generation";
import { isGenerationActive } from "@/features/generations/utils";
import { getOnModelProgressMessage } from "@/features/on-model/constants";
import { buildOnModelGenerationInput } from "@/features/on-model/generation-input";
import {
  selectCanGenerate,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";
import { libraryKeys } from "@/lib/query/keys";

export function useOnModelStudioGenerate() {
  const queryClient = useQueryClient();
  const canGenerate = useOnModelStore(selectCanGenerate);
  const selectedModelId = useOnModelStore((state) => state.selectedModelId);
  const uploadedModel = useOnModelStore((state) => state.uploadedModel);
  const top = useOnModelStore((state) => state.top);
  const bottom = useOnModelStore((state) => state.bottom);
  const projectName = useOnModelStore((state) => state.projectName);
  const projectId = useOnModelStore((state) => state.projectId);
  const outputChoice = useOnModelStore((state) => state.outputChoice);
  const activeGenerationId = useOnModelStore(
    (state) => state.activeGenerationId,
  );
  const generationStatus = useOnModelStore((state) => state.generationStatus);
  const generationStage = useOnModelStore((state) => state.generationStage);
  const generationStartedAt = useOnModelStore(
    (state) => state.generationStartedAt,
  );
  const setActiveGenerationId = useOnModelStore(
    (state) => state.setActiveGenerationId,
  );
  const setProjectId = useOnModelStore((state) => state.setProjectId);
  const markGenerationStarted = useOnModelStore(
    (state) => state.markGenerationStarted,
  );
  const applyRemoteGeneration = useOnModelStore(
    (state) => state.applyRemoteGeneration,
  );
  const failGeneration = useOnModelStore((state) => state.failGeneration);

  const createGeneration = useCreateOnModelGeneration();
  const retryGeneration = useRetryOnModelGeneration();
  const { data: activeGeneration } = useOnModelGeneration(activeGenerationId);

  const isGenerating =
    createGeneration.isPending ||
    retryGeneration.isPending ||
    generationStatus === "processing" ||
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
    if (!activeGeneration) {
      return;
    }

    applyRemoteGeneration(activeGeneration);

    if (activeGeneration.status === "completed") {
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
    }
  }, [activeGeneration, applyRemoteGeneration, queryClient]);

  function startGeneration() {
    if (!canStart) {
      return;
    }

    const input = buildOnModelGenerationInput({
      selectedModelId,
      uploadedModel,
      top,
      bottom,
      projectName,
      projectId,
      outputChoice,
    });

    if (!input) {
      return;
    }

    markGenerationStarted();
    createGeneration.mutate(input, {
      onSuccess: (generation) => {
        setActiveGenerationId(generation.id);
        if (generation.project_id) {
          setProjectId(generation.project_id);
        }
        applyRemoteGeneration(generation);
      },
      onError: (error) => {
        failGeneration(error.message);
      },
    });
  }

  function retryActiveGeneration() {
    if (isGenerating) {
      return;
    }

    const failedJob =
      activeGeneration?.status === "failed" ? activeGeneration : null;

    // A dropped request never saves a job, so Try again starts a new one.
    if (!failedJob || failedJob.error_code === "upload") {
      startGeneration();
      return;
    }

    markGenerationStarted();
    retryGeneration.mutate(failedJob.id, {
      onSuccess: (generation) => {
        setActiveGenerationId(generation.id);
        if (generation.project_id) {
          setProjectId(generation.project_id);
        }
        applyRemoteGeneration(generation);
      },
      onError: (error) => {
        failGeneration(error.message);
      },
    });
  }

  const progressStatus =
    generationStatus === "idle" || generationStatus === "processing"
      ? "processing"
      : generationStatus;

  return {
    activeGeneration,
    canStart,
    error: createGeneration.error ?? retryGeneration.error,
    isGenerating,
    progressMessage: isGenerating
      ? getOnModelProgressMessage(progressStatus, generationStage)
      : "",
    retryActiveGeneration,
    stage: generationStage,
    startGeneration,
    startedAt: generationStartedAt,
  };
}

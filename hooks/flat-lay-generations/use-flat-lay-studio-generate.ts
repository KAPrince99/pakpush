"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  FLAT_LAY_SESSION_TITLE,
  getFlatLayProgressMessage,
} from "@/features/flat-lay/constants";
import {
  selectCanGenerate,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import { isGenerationActive } from "@/features/generations/utils";
import { useCreateFlatLayGeneration } from "@/hooks/flat-lay-generations/use-create-flat-lay-generation";
import { useFlatLayGeneration } from "@/hooks/flat-lay-generations/use-flat-lay-generation";
import { useRetryFlatLayGeneration } from "@/hooks/flat-lay-generations/use-retry-flat-lay-generation";
import { libraryKeys } from "@/lib/query/keys";
import type { CreateFlatLayGenerationActionInput } from "@/schemas/flat-lay/flat-lay-generation.schema";

export function useFlatLayStudioGenerate() {
  const queryClient = useQueryClient();
  const canGenerate = useFlatLayStore(selectCanGenerate);
  const top = useFlatLayStore((state) => state.top);
  const bottom = useFlatLayStore((state) => state.bottom);
  const projectName = useFlatLayStore((state) => state.projectName);
  const projectId = useFlatLayStore((state) => state.projectId);
  const activeGenerationId = useFlatLayStore(
    (state) => state.activeGenerationId,
  );
  const generationStatus = useFlatLayStore((state) => state.generationStatus);
  const generationStage = useFlatLayStore((state) => state.generationStage);
  const generationStartedAt = useFlatLayStore(
    (state) => state.generationStartedAt,
  );
  const setActiveGenerationId = useFlatLayStore(
    (state) => state.setActiveGenerationId,
  );
  const setProjectId = useFlatLayStore((state) => state.setProjectId);
  const markGenerationStarted = useFlatLayStore(
    (state) => state.markGenerationStarted,
  );
  const applyRemoteGeneration = useFlatLayStore(
    (state) => state.applyRemoteGeneration,
  );
  const failGeneration = useFlatLayStore((state) => state.failGeneration);

  const createGeneration = useCreateFlatLayGeneration();
  const retryGeneration = useRetryFlatLayGeneration();
  const { data: activeGeneration } = useFlatLayGeneration(activeGenerationId);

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

  function packInput(): CreateFlatLayGenerationActionInput | null {
    if (!top.front?.confirmed) {
      return null;
    }

    return {
      topFrontFile: top.front.file,
      ...(top.back ? { topBackFile: top.back.file } : {}),
      ...(bottom.front?.confirmed
        ? { bottomFrontFile: bottom.front.file }
        : {}),
      ...(bottom.front?.confirmed && bottom.back
        ? { bottomBackFile: bottom.back.file }
        : {}),
      projectName: projectName.trim() || FLAT_LAY_SESSION_TITLE,
      ...(projectId ? { projectId } : {}),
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
      ? getFlatLayProgressMessage(progressStatus, generationStage)
      : "",
    retryActiveGeneration,
    stage: generationStage,
    startGeneration,
    startedAt: generationStartedAt,
  };
}

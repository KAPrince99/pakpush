"use client";

import { useIsMutating } from "@tanstack/react-query";
import { useState } from "react";
import { getFlatLayProgressMessage } from "@/features/flat-lay/constants";
import { buildFlatLayGenerationInput } from "@/features/flat-lay/generation-input";
import { getFlatLayResultUrl } from "@/features/flat-lay/result-url";
import {
  selectCanGenerate,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import { isGenerationActive } from "@/features/generations/utils";
import {
  FLAT_LAY_CREATE_MUTATION_KEY,
  useCreateFlatLayGeneration,
} from "@/hooks/flat-lay-generations/use-create-flat-lay-generation";
import { useFlatLayGeneration } from "@/hooks/flat-lay-generations/use-flat-lay-generation";
import {
  FLAT_LAY_RETRY_MUTATION_KEY,
  useRetryFlatLayGeneration,
} from "@/hooks/flat-lay-generations/use-retry-flat-lay-generation";
import { toSafeError } from "@/lib/errors";

export function useFlatLayStudioGenerate() {
  const canGenerate = useFlatLayStore(selectCanGenerate);
  const top = useFlatLayStore((state) => state.top);
  const bottom = useFlatLayStore((state) => state.bottom);
  const projectName = useFlatLayStore((state) => state.projectName);
  const projectId = useFlatLayStore((state) => state.projectId);
  const activeGenerationId = useFlatLayStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useFlatLayStore(
    (state) => state.setActiveGenerationId,
  );
  const setProjectId = useFlatLayStore((state) => state.setProjectId);
  const setEditorPanel = useFlatLayStore((state) => state.setEditorPanel);
  const [startedAt, setStartedAt] = useState<number | null>(null);

  const createGeneration = useCreateFlatLayGeneration();
  const retryGeneration = useRetryFlatLayGeneration();
  const { data: activeGeneration } = useFlatLayGeneration(activeGenerationId);
  const creating =
    useIsMutating({ mutationKey: FLAT_LAY_CREATE_MUTATION_KEY }) > 0;
  const retrying =
    useIsMutating({ mutationKey: FLAT_LAY_RETRY_MUTATION_KEY }) > 0;

  const status = activeGeneration?.status;
  const stage = activeGeneration?.stage ?? "preparing";
  const isGenerating =
    creating || retrying || (status ? isGenerationActive(status) : false);
  const outputUrl = activeGeneration?.outputUrl ?? null;
  const hasGeneratedResult = status === "completed" && Boolean(outputUrl);
  const resultUrl = getFlatLayResultUrl({
    status,
    isGenerating,
    outputUrl,
  });
  const failedUpload = activeGeneration?.errorCode === "upload";
  const canRetryFailedJob =
    status === "failed" && !isGenerating && (failedUpload ? canGenerate : true);
  const canStart = isGenerating
    ? false
    : status === "failed"
      ? canRetryFailedJob
      : canGenerate;
  const generationError =
    status === "failed"
      ? (activeGeneration?.error ??
        toSafeError(createGeneration.error ?? retryGeneration.error).message)
      : null;

  function rememberGeneration(generation: {
    id: string;
    projectId: string | null;
  }) {
    setActiveGenerationId(generation.id);
    if (generation.projectId) {
      setProjectId(generation.projectId);
    }
  }

  function startGeneration() {
    if (!canStart) {
      return;
    }

    const input = buildFlatLayGenerationInput({
      top,
      bottom,
      projectName,
      projectId,
    });

    if (!input) {
      return;
    }

    setStartedAt(Date.now());
    setEditorPanel("result");
    createGeneration.mutate(input, {
      onSuccess: rememberGeneration,
    });
  }

  function retryActiveGeneration() {
    if (isGenerating) {
      return;
    }

    if (
      !activeGeneration ||
      activeGeneration.status !== "failed" ||
      failedUpload
    ) {
      startGeneration();
      return;
    }

    setStartedAt(Date.now());
    setEditorPanel("result");
    retryGeneration.mutate(activeGeneration.id, {
      onSuccess: rememberGeneration,
    });
  }

  const progressStatus =
    !status || status === "pending" || status === "processing"
      ? "processing"
      : status;

  return {
    activeGeneration,
    canStart,
    error: createGeneration.error ?? retryGeneration.error,
    generationError,
    hasGeneratedResult,
    isGenerating,
    outputUrl,
    productCategory: activeGeneration?.productCategory ?? null,
    productType: activeGeneration?.productType ?? null,
    progressMessage: isGenerating
      ? getFlatLayProgressMessage(progressStatus, stage)
      : "",
    resultUrl,
    retryActiveGeneration,
    stage,
    startGeneration,
    startedAt,
    status,
  };
}

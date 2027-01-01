"use client";

import { useIsMutating } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { isGenerationActive } from "@/features/generations/utils";
import { getVirtualTryOnProgressMessage } from "@/features/virtual-try-on/constants";
import { buildVirtualTryOnGenerationInput } from "@/features/virtual-try-on/generation-input";
import { getVirtualTryOnResultUrl } from "@/features/virtual-try-on/result-url";
import {
  selectCanGenerate,
  useVirtualTryOnStore,
} from "@/features/virtual-try-on/store/virtual-try-on-store";
import {
  VIRTUAL_TRY_ON_CREATE_MUTATION_KEY,
  useCreateVirtualTryOnGeneration,
} from "@/hooks/virtual-try-on-generations/use-create-virtual-try-on-generation";
import { useVirtualTryOnGeneration } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-generation";
import {
  VIRTUAL_TRY_ON_RETRY_MUTATION_KEY,
  useRetryVirtualTryOnGeneration,
} from "@/hooks/virtual-try-on-generations/use-retry-virtual-try-on-generation";
import { resolveStudioGenerationNote } from "@/features/studio-shell/generation-options";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { toSafeError } from "@/lib/errors";

export function useVirtualTryOnStudioGenerate() {
  const canGenerate = useVirtualTryOnStore(selectCanGenerate);
  const personPhoto = useVirtualTryOnStore((state) => state.personPhoto);
  const selectedProductId = useVirtualTryOnStore(
    (state) => state.selectedProductId,
  );
  const uploadedProduct = useVirtualTryOnStore(
    (state) => state.uploadedProduct,
  );
  const activeGenerationId = useVirtualTryOnStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useVirtualTryOnStore(
    (state) => state.setActiveGenerationId,
  );
  const projectName = useVirtualTryOnStore((state) => state.projectName);
  const projectId = useVirtualTryOnStore((state) => state.projectId);
  const generationNote = useVirtualTryOnStore(
    (state) => state.generationNote,
  );
  const changePrompt = useVirtualTryOnStore((state) => state.changePrompt);
  const setProjectId = useVirtualTryOnStore((state) => state.setProjectId);
  const setEditorPanel = useVirtualTryOnStore(
    (state) => state.setEditorPanel,
  );
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const wasGeneratingRef = useRef(false);

  const createGeneration = useCreateVirtualTryOnGeneration();
  const retryGeneration = useRetryVirtualTryOnGeneration();
  const { data: activeGeneration } =
    useVirtualTryOnGeneration(activeGenerationId);
  const creating =
    useIsMutating({ mutationKey: VIRTUAL_TRY_ON_CREATE_MUTATION_KEY }) > 0;
  const retrying =
    useIsMutating({ mutationKey: VIRTUAL_TRY_ON_RETRY_MUTATION_KEY }) > 0;

  const status = activeGeneration?.status;
  useInvalidateUsageOnSettle(activeGenerationId, status);
  useInvalidateLibraryOnSettle(activeGenerationId, status);
  const stage = activeGeneration?.stage ?? "preparing";
  const isGenerating =
    creating || retrying || (status ? isGenerationActive(status) : false);
  const outputUrl = activeGeneration?.outputUrl ?? null;
  const hasGeneratedResult = status === "completed" && Boolean(outputUrl);
  const resultUrl = getVirtualTryOnResultUrl({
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

  useEffect(() => {
    if (isGenerating) {
      wasGeneratingRef.current = true;
      return;
    }

    if (wasGeneratingRef.current && hasGeneratedResult) {
      setEditorPanel("result");
    }

    wasGeneratingRef.current = false;
  }, [hasGeneratedResult, isGenerating, setEditorPanel]);

  function startGeneration() {
    if (!canStart) {
      return;
    }

    const input = buildVirtualTryOnGenerationInput({
      personPhoto,
      selectedProductId,
      uploadedProduct,
      projectName,
      projectId,
      generationNote: resolveStudioGenerationNote(changePrompt, generationNote),
    });

    if (!input) {
      return;
    }

    setStartedAt(Date.now());
    setEditorPanel("settings");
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
    setEditorPanel("settings");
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
    activeGenerationId,
    canGenerate,
    canStart,
    error: createGeneration.error ?? retryGeneration.error,
    generationError,
    hasGeneratedResult,
    isGenerating,
    isStarting: creating || retrying,
    outputUrl,
    progressMessage: isGenerating
      ? getVirtualTryOnProgressMessage(progressStatus, stage)
      : "",
    resultUrl,
    retryActiveGeneration,
    stage,
    startGeneration,
    startedAt,
    status,
  };
}

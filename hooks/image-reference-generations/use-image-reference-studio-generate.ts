"use client";

import { useIsMutating } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { isGenerationActive } from "@/features/generations/utils";
import { getImageReferenceProgressMessage } from "@/features/image-reference/constants";
import { buildImageReferenceGenerationInput } from "@/features/image-reference/generation-input";
import { getImageReferenceResultUrl } from "@/features/image-reference/result-url";
import {
  selectCanGenerate,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import {
  IMAGE_REFERENCE_CREATE_MUTATION_KEY,
  useCreateImageReferenceGeneration,
} from "@/hooks/image-reference-generations/use-create-image-reference-generation";
import { useImageReferenceGeneration } from "@/hooks/image-reference-generations/use-image-reference-generation";
import {
  IMAGE_REFERENCE_RETRY_MUTATION_KEY,
  useRetryImageReferenceGeneration,
} from "@/hooks/image-reference-generations/use-retry-image-reference-generation";
import { resolveStudioGenerationNote } from "@/features/studio-shell/generation-options";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { toSafeError } from "@/lib/errors";

export function useImageReferenceStudioGenerate() {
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
  const generationNote = useImageReferenceStore(
    (state) => state.generationNote,
  );
  const changePrompt = useImageReferenceStore((state) => state.changePrompt);
  const setProjectId = useImageReferenceStore((state) => state.setProjectId);
  const setView = useImageReferenceStore((state) => state.setView);
  const setEditorPanel = useImageReferenceStore((state) => state.setEditorPanel);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const wasGeneratingRef = useRef(false);

  const createGeneration = useCreateImageReferenceGeneration();
  const retryGeneration = useRetryImageReferenceGeneration();
  const { data: activeGeneration } = useImageReferenceGeneration(
    activeGenerationId,
  );
  const creating =
    useIsMutating({ mutationKey: IMAGE_REFERENCE_CREATE_MUTATION_KEY }) > 0;
  const retrying =
    useIsMutating({ mutationKey: IMAGE_REFERENCE_RETRY_MUTATION_KEY }) > 0;

  const status = activeGeneration?.status;
  useInvalidateUsageOnSettle(activeGenerationId, status);
  useInvalidateLibraryOnSettle(activeGenerationId, status);
  const stage = activeGeneration?.stage ?? "preparing";
  const isGenerating =
    creating || retrying || (status ? isGenerationActive(status) : false);
  const outputUrl = activeGeneration?.outputUrl ?? null;
  const hasGeneratedResult = status === "completed" && Boolean(outputUrl);
  const resultUrl = getImageReferenceResultUrl({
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

    const input = buildImageReferenceGenerationInput({
      reference,
      selectedModelId,
      uploadedModel,
      top,
      bottom,
      projectName,
      projectId,
      generationNote: resolveStudioGenerationNote(changePrompt, generationNote),
    });

    if (!input) {
      return;
    }

    setStartedAt(Date.now());
    setView("results");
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
    setView("results");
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
      ? getImageReferenceProgressMessage(progressStatus, stage)
      : "",
    resultUrl,
    retryActiveGeneration,
    stage,
    startGeneration,
    startedAt,
    status,
  };
}

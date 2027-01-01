"use client";

import { useIsMutating } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { getFlatLayProgressMessage } from "@/features/flat-lay/constants";
import { buildFlatLayGenerationInput } from "@/features/flat-lay/generation-input";
import {
  getFlatLayResultUrl,
  getFlatLayShowGeneratedViews,
} from "@/features/flat-lay/result-url";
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
import { useFlatLayGenerationsByBatch } from "@/hooks/flat-lay-generations/use-flat-lay-generations-by-batch";
import {
  FLAT_LAY_RETRY_MUTATION_KEY,
  useRetryFlatLayGeneration,
} from "@/hooks/flat-lay-generations/use-retry-flat-lay-generation";
import { resolveStudioGenerationNote } from "@/features/studio-shell/generation-options";
import {
  formatPartialChargeNotice,
  joinGenerationNotices,
} from "@/features/usage/partial-charge-copy";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { useUsageSummary } from "@/hooks/usage/use-usage-summary";
import { toSafeError } from "@/lib/errors";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export function useFlatLayStudioGenerate() {
  const canGenerate = useFlatLayStore(selectCanGenerate);
  const productPhotos = useFlatLayStore((state) => state.productPhotos);
  const outputMode = useFlatLayStore((state) => state.outputMode);
  const multiDetection = useFlatLayStore((state) => state.multiDetection);
  const projectName = useFlatLayStore((state) => state.projectName);
  const projectId = useFlatLayStore((state) => state.projectId);
  const generationNote = useFlatLayStore((state) => state.generationNote);
  const changePrompt = useFlatLayStore((state) => state.changePrompt);
  const backgroundPreset = useFlatLayStore((state) => state.backgroundPreset);
  const activeGenerationId = useFlatLayStore(
    (state) => state.activeGenerationId,
  );
  const activeBatchId = useFlatLayStore((state) => state.activeBatchId);
  const setActiveGenerationId = useFlatLayStore(
    (state) => state.setActiveGenerationId,
  );
  const setActiveBatchId = useFlatLayStore((state) => state.setActiveBatchId);
  const setProjectId = useFlatLayStore((state) => state.setProjectId);
  const setEditorPanel = useFlatLayStore((state) => state.setEditorPanel);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const wasGeneratingRef = useRef(false);

  const createGeneration = useCreateFlatLayGeneration();
  const retryGeneration = useRetryFlatLayGeneration();
  const { data: activeGeneration } = useFlatLayGeneration(activeGenerationId);
  const { data: batchGenerations = [] } =
    useFlatLayGenerationsByBatch(activeBatchId);
  const usageSummary = useUsageSummary("month");
  const isPro = usageSummary.data?.plan === "pro";

  const creating =
    useIsMutating({ mutationKey: FLAT_LAY_CREATE_MUTATION_KEY }) > 0;
  const retrying =
    useIsMutating({ mutationKey: FLAT_LAY_RETRY_MUTATION_KEY }) > 0;

  const isBatch = Boolean(activeBatchId);
  const siblings = isBatch ? batchGenerations : [];

  const batchActive = siblings.some(
    (generation) =>
      generation.status && isGenerationActive(generation.status),
  );
  const failedSiblings = siblings.filter(
    (generation) => generation.status === "failed",
  );
  const batchFailed = failedSiblings[0];
  const completedSiblings = siblings.filter(
    (generation) =>
      generation.status === "completed" && Boolean(generation.outputUrl),
  );
  const batchCompletedUrls = completedSiblings.map(
    (generation) => generation.outputUrl!,
  );
  const isPartialBatch =
    isBatch &&
    completedSiblings.length > 0 &&
    failedSiblings.length > 0 &&
    !batchActive;

  const selectedSibling = isBatch
    ? (siblings.find((generation) => generation.id === activeGenerationId) ??
      completedSiblings[0] ??
      siblings[0] ??
      null)
    : null;

  const status = isBatch
    ? batchActive
      ? "processing"
      : batchFailed && batchCompletedUrls.length === 0
        ? "failed"
        : batchCompletedUrls.length > 0
          ? "completed"
          : activeGeneration?.status
    : activeGeneration?.status;

  const settleId = activeBatchId ?? activeGenerationId;
  useInvalidateUsageOnSettle(settleId, status);
  useInvalidateLibraryOnSettle(settleId, status);

  const stage = isBatch
    ? (siblings.find((generation) => isGenerationActive(generation.status))
        ?.stage ??
      activeGeneration?.stage ??
      "preparing")
    : (activeGeneration?.stage ?? "preparing");

  const isGenerating =
    creating ||
    retrying ||
    (isBatch
      ? batchActive
      : status
        ? isGenerationActive(status)
        : false);

  const outputUrl = isBatch
    ? (selectedSibling?.outputUrl ?? completedSiblings[0]?.outputUrl ?? null)
    : (activeGeneration?.outputUrl ?? null);

  const resultUrls = useMemo(() => {
    if (isBatch) {
      return batchCompletedUrls;
    }

    return outputUrl ? [outputUrl] : [];
  }, [batchCompletedUrls, isBatch, outputUrl]);

  const hasGeneratedResult = resultUrls.length > 0;
  const showGeneratedViews = getFlatLayShowGeneratedViews({
    isBatch,
    siblingCount: siblings.length,
    completedCount: completedSiblings.length,
  });
  const resultUrl = getFlatLayResultUrl({
    status,
    isGenerating,
    outputUrl,
  });

  const failedUpload = isBatch
    ? batchFailed?.errorCode === "upload"
    : activeGeneration?.errorCode === "upload";

  const canRetryFailedJob =
    status === "failed" && !isGenerating && (failedUpload ? canGenerate : true);

  const canStart = isGenerating
    ? false
    : status === "failed"
      ? canRetryFailedJob
      : canGenerate;

  const baseGenerationError =
    status === "failed"
      ? (batchFailed?.error ??
        activeGeneration?.error ??
        toSafeError(createGeneration.error ?? retryGeneration.error).message)
      : isPartialBatch
        ? `${failedSiblings.length} of ${siblings.length} images failed.`
        : null;
  const chargeNotice =
    isPartialBatch || (status === "failed" && completedSiblings.length > 0)
      ? formatPartialChargeNotice({
          tool: "flat_lay",
          successCount: completedSiblings.length,
          totalCount: Math.max(siblings.length, 1),
          isPro,
        })
      : null;
  const generationError = joinGenerationNotices(
    baseGenerationError,
    chargeNotice,
  );

  function rememberGeneration(generation: FlatLayGenerationView) {
    setActiveGenerationId(generation.id);
    setActiveBatchId(generation.batchId);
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

    const input = buildFlatLayGenerationInput({
      productPhotos,
      outputMode,
      multiDetection,
      projectName,
      projectId,
      generationNote: resolveStudioGenerationNote(changePrompt, generationNote),
      backgroundPreset,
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

    const failedTarget = isBatch
      ? batchFailed
      : activeGeneration?.status === "failed"
        ? activeGeneration
        : null;

    if (!failedTarget || failedUpload) {
      startGeneration();
      return;
    }

    setStartedAt(Date.now());
    setEditorPanel("settings");
    retryGeneration.mutate(failedTarget.id, {
      onSuccess: rememberGeneration,
    });
  }

  const progressStatus =
    !status || status === "pending" || status === "processing"
      ? "processing"
      : status;

  return {
    activeBatchId,
    activeGeneration,
    batchGenerations: siblings,
    canStart,
    error: createGeneration.error ?? retryGeneration.error,
    generationError,
    hasGeneratedResult,
    isGenerating,
    outputUrl,
    productCategory:
      selectedSibling?.productCategory ??
      activeGeneration?.productCategory ??
      null,
    productType:
      selectedSibling?.productType ?? activeGeneration?.productType ?? null,
    progressMessage: isGenerating
      ? getFlatLayProgressMessage(progressStatus, stage)
      : "",
    resultUrl,
    resultUrls,
    retryActiveGeneration,
    showGeneratedViews,
    stage,
    startGeneration,
    startedAt,
    status,
  };
}

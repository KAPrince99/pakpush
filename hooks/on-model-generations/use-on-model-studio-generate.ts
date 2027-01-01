"use client";

import { useIsMutating } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { isGenerationActive } from "@/features/generations/utils";
import { getOnModelProgressMessage } from "@/features/on-model/constants";
import { buildOnModelGenerationInput } from "@/features/on-model/generation-input";
import {
  getOnModelBackIsGenerating,
  getOnModelResultUrl,
  getOnModelShowGeneratedViews,
} from "@/features/on-model/result-url";
import {
  selectCanGenerate,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";
import {
  ON_MODEL_CREATE_MUTATION_KEY,
  useCreateOnModelGeneration,
} from "@/hooks/on-model-generations/use-create-on-model-generation";
import { useOnModelGeneration } from "@/hooks/on-model-generations/use-on-model-generation";
import {
  ON_MODEL_RETRY_MUTATION_KEY,
  useRetryOnModelGeneration,
} from "@/hooks/on-model-generations/use-retry-on-model-generation";
import { resolveStudioGenerationNote } from "@/features/studio-shell/generation-options";
import {
  formatPartialChargeNotice,
  joinGenerationNotices,
} from "@/features/usage/partial-charge-copy";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { useUsageSummary } from "@/hooks/usage/use-usage-summary";
import { toSafeError } from "@/lib/errors";

export function useOnModelStudioGenerate() {
  const canGenerate = useOnModelStore(selectCanGenerate);
  const selectedModelId = useOnModelStore((state) => state.selectedModelId);
  const uploadedModel = useOnModelStore((state) => state.uploadedModel);
  const top = useOnModelStore((state) => state.top);
  const bottom = useOnModelStore((state) => state.bottom);
  const projectName = useOnModelStore((state) => state.projectName);
  const projectId = useOnModelStore((state) => state.projectId);
  const generationNote = useOnModelStore((state) => state.generationNote);
  const changePrompt = useOnModelStore((state) => state.changePrompt);
  const backgroundPreset = useOnModelStore((state) => state.backgroundPreset);
  const backgroundSceneId = useOnModelStore((state) => state.backgroundSceneId);
  const outputChoice = useOnModelStore((state) => state.outputChoice);
  const resultView = useOnModelStore((state) => state.resultView);
  const activeGenerationId = useOnModelStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useOnModelStore(
    (state) => state.setActiveGenerationId,
  );
  const setProjectId = useOnModelStore((state) => state.setProjectId);
  const setEditorPanel = useOnModelStore((state) => state.setEditorPanel);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const wasGeneratingRef = useRef(false);

  const createGeneration = useCreateOnModelGeneration();
  const retryGeneration = useRetryOnModelGeneration();
  const { data: activeGeneration } = useOnModelGeneration(activeGenerationId);
  const usageSummary = useUsageSummary("month");
  const isPro = usageSummary.data?.plan === "pro";
  const creating =
    useIsMutating({ mutationKey: ON_MODEL_CREATE_MUTATION_KEY }) > 0;
  const retrying =
    useIsMutating({ mutationKey: ON_MODEL_RETRY_MUTATION_KEY }) > 0;

  const status = activeGeneration?.status;
  useInvalidateUsageOnSettle(activeGenerationId, status);
  useInvalidateLibraryOnSettle(activeGenerationId, status);
  const stage = activeGeneration?.stage ?? "preparing";
  const isGenerating =
    creating || retrying || (status ? isGenerationActive(status) : false);
  const outputUrl = activeGeneration?.outputUrl ?? null;
  const outputBackUrl = activeGeneration?.outputBackUrl ?? null;
  const activeOutputChoice = activeGeneration?.outputChoice ?? outputChoice;
  const resultState = {
    status,
    isGenerating,
    resultView,
    outputUrl,
    outputBackUrl,
    outputChoice: activeOutputChoice,
  };
  const hasGeneratedResult = Boolean(outputUrl || outputBackUrl);
  const resultUrl = getOnModelResultUrl(resultState);
  const backIsGenerating = getOnModelBackIsGenerating(resultState);
  const showGeneratedViews = getOnModelShowGeneratedViews(resultState);
  const failedUpload = activeGeneration?.errorCode === "upload";
  const canRetryFailedJob =
    status === "failed" && !isGenerating && (failedUpload ? canGenerate : true);
  const canStart = isGenerating
    ? false
    : status === "failed"
      ? canRetryFailedJob
      : canGenerate;
  const successCount =
    (outputUrl ? 1 : 0) + (outputBackUrl ? 1 : 0);
  const totalCount = activeOutputChoice === "front_and_back" ? 2 : 1;
  const baseGenerationError =
    status === "failed"
      ? (activeGeneration?.error ??
        toSafeError(createGeneration.error ?? retryGeneration.error).message)
      : null;
  const chargeNotice =
    status === "failed"
      ? formatPartialChargeNotice({
          tool: "on_model",
          successCount,
          totalCount,
          isPro,
        })
      : null;
  const generationError = joinGenerationNotices(
    baseGenerationError,
    chargeNotice,
  );
  const postImageUrls = useMemo(
    () =>
      outputUrl && outputBackUrl ? [outputUrl, outputBackUrl] : undefined,
    [outputBackUrl, outputUrl],
  );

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

    const input = buildOnModelGenerationInput({
      selectedModelId,
      uploadedModel,
      top,
      bottom,
      projectName,
      projectId,
      outputChoice,
      generationNote: resolveStudioGenerationNote(changePrompt, generationNote),
      backgroundPreset,
      backgroundSceneId,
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
    backIsGenerating,
    canStart,
    error: createGeneration.error ?? retryGeneration.error,
    generationError,
    hasGeneratedResult,
    isGenerating,
    outputBackUrl,
    outputUrl,
    postImageUrls,
    progressMessage: isGenerating
      ? getOnModelProgressMessage(progressStatus, stage)
      : "",
    resultUrl,
    retryActiveGeneration,
    showGeneratedViews,
    stage,
    startGeneration,
    startedAt,
    status,
  };
}

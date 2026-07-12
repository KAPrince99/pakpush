"use client";

import { Button } from "@/components/ui/button";
import { getGenerationOutputByAngle } from "@/features/generations/get-generation-outputs";
import {
  getGenerationStatusLabel,
  isGenerationActive,
} from "@/features/generations/utils";
import { StudioEmptyState } from "@/features/studio/components/studio-empty-state";
import { studioIcons } from "@/features/studio/components/studio-icons";
import {
  selectCanGenerate,
  selectHasActiveModel,
  selectHasSelectedProduct,
  useStudioStore,
} from "@/features/studio/store/studio-store";
import { useGeneration } from "@/hooks/generations/use-generation";
import { useRetryGeneration } from "@/hooks/generations/use-retry-generation";
import { useStudioGenerate } from "@/hooks/generations/use-studio-generate";

function GenerationLoadingState({
  status,
}: {
  status: "pending" | "processing";
}) {
  const SparklesIcon = studioIcons.sparkles;

  return (
    <StudioEmptyState
      className="min-h-[360px] flex-1"
      icon={<SparklesIcon />}
      title={getGenerationStatusLabel(status)}
      description={
        status === "pending"
          ? "Your generation is queued and will start shortly."
          : "Creating your campaign-quality try-on image."
      }
    />
  );
}

function GenerationOutputImage({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const { canStart, isGenerating, regenerate } = useStudioGenerate();

  return (
    <div className="flex min-h-[640px] flex-1 flex-col gap-4 lg:min-h-[780px]">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="relative min-h-[560px] flex-1 bg-zinc-50 dark:bg-zinc-900/50 lg:min-h-[680px]">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative aspect-[3/4] h-full max-h-[min(92vh,1000px)] w-full max-w-[min(100%,800px)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt}
                className="absolute inset-0 h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
        <Button
          type="button"
          onClick={regenerate}
          disabled={!canStart}
          className="w-full sm:w-auto"
        >
          {isGenerating ? "Generating..." : "Regenerate"}
        </Button>
        <p className="text-center text-xs text-zinc-500 dark:text-zinc-400 sm:text-left">
          Try another take if the fit looks off
        </p>
      </div>
    </div>
  );
}

function GenerationFailedState({
  error,
  generationId,
}: {
  error: string;
  generationId: string;
}) {
  const SparklesIcon = studioIcons.sparkles;
  const retryGeneration = useRetryGeneration();
  const setActiveGenerationId = useStudioStore(
    (state) => state.setActiveGenerationId,
  );

  function handleRetry() {
    retryGeneration.mutate(generationId, {
      onSuccess: (generation) => {
        setActiveGenerationId(generation.id);
      },
    });
  }

  return (
    <StudioEmptyState
      className="min-h-[360px] flex-1"
      icon={<SparklesIcon />}
      title="Generation failed"
      description={error}
      action={
        <Button
          type="button"
          variant="secondary"
          onClick={handleRetry}
          disabled={retryGeneration.isPending}
        >
          {retryGeneration.isPending ? "Retrying..." : "Try again"}
        </Button>
      }
    />
  );
}

export function StudioGenerationPreview() {
  const hasSelectedProduct = useStudioStore(selectHasSelectedProduct);
  const hasActiveModel = useStudioStore(selectHasActiveModel);
  const canGenerate = useStudioStore(selectCanGenerate);
  const selectedGenerationAngle = useStudioStore(
    (state) => state.selectedGenerationAngle,
  );
  const activeGenerationId = useStudioStore(
    (state) => state.activeGenerationId,
  );
  const { isGenerating } = useStudioGenerate();
  const { data: generation } = useGeneration(activeGenerationId);
  const SparklesIcon = studioIcons.sparkles;

  if (isGenerating || (generation && isGenerationActive(generation.status))) {
    return (
      <GenerationLoadingState
        status={generation?.status === "processing" ? "processing" : "pending"}
      />
    );
  }

  if (generation?.status === "completed") {
    const selectedOutput = getGenerationOutputByAngle(
      generation,
      selectedGenerationAngle,
    );

    if (selectedOutput) {
      return (
        <GenerationOutputImage
          src={selectedOutput.url}
          alt={`${selectedOutput.label} generated try-on`}
        />
      );
    }
  }

  if (generation?.status === "failed") {
    return (
      <GenerationFailedState
        error={generation.error ?? "Something went wrong. Please try again."}
        generationId={generation.id}
      />
    );
  }

  const title = canGenerate
    ? "Ready to generate"
    : hasActiveModel || hasSelectedProduct
      ? "Almost ready"
      : "Generate your try-on";

  const description = canGenerate
    ? "Your campaign-quality try-on image will appear here after generation."
    : hasActiveModel
      ? "Select a product on the Product tab, then return here to generate."
      : hasSelectedProduct
        ? "Select a model on the Model tab, then return here to generate."
        : "Select a model and product first.";

  return (
    <StudioEmptyState
      icon={<SparklesIcon />}
      title={title}
      description={description}
      className="min-h-[360px] flex-1"
    />
  );
}

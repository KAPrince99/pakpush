"use client";

import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import {
  getGenerationStatusLabel,
  isGenerationActive,
} from "@/features/generations/utils";
import {
  selectCanGenerate,
  selectHasActiveModel,
  selectHasReference,
  selectHasSelectedProduct,
  useReferenceStore,
} from "@/features/reference/store/reference-store";
import { StudioEmptyState } from "@/features/studio/components/studio-empty-state";
import { studioIcons } from "@/features/studio/components/studio-icons";
import { useReferenceStudioGenerate } from "@/hooks/reference-generations/use-reference-studio-generate";
import { useDownloadImage } from "@/hooks/use-download-image";

function downloadFilename(generationId: string) {
  return `pakpush-reference-${generationId.slice(0, 8)}.webp`;
}

export function ReferenceGenerationPreview() {
  const hasReference = useReferenceStore(selectHasReference);
  const hasSelectedProduct = useReferenceStore(selectHasSelectedProduct);
  const hasActiveModel = useReferenceStore(selectHasActiveModel);
  const canGenerate = useReferenceStore(selectCanGenerate);
  const {
    activeGeneration,
    canStart,
    isGenerating,
    regenerate,
    startGeneration,
  } = useReferenceStudioGenerate();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const SparklesIcon = studioIcons.sparkles;

  const showResult =
    activeGeneration?.status === "completed" && !!activeGeneration.output_url;
  const showFailed = activeGeneration?.status === "failed";
  const showLoading =
    isGenerating ||
    (activeGeneration != null && isGenerationActive(activeGeneration.status));

  if (showLoading) {
    return (
      <StudioEmptyState
        className="min-h-[360px] flex-1"
        icon={<PakpushSpinner className="size-8" tone="onSurface" />}
        title={getGenerationStatusLabel(
          activeGeneration?.status === "processing" ? "processing" : "pending",
        )}
        description="Locking the reference scene with your model and glasses."
      />
    );
  }

  if (showFailed) {
    return (
      <StudioEmptyState
        className="min-h-[360px] flex-1"
        icon={<SparklesIcon />}
        title="Generation failed"
        description={
          activeGeneration?.error ?? "Something went wrong. Please try again."
        }
        action={
          <Button
            type="button"
            variant="secondary"
            disabled={!canStart}
            onClick={startGeneration}
          >
            Try again
          </Button>
        }
      />
    );
  }

  if (showResult && activeGeneration.output_url) {
    return (
      <div className="flex min-h-[640px] flex-1 flex-col gap-4 lg:min-h-[780px]">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-surface">
          <div className="relative min-h-[560px] flex-1 bg-hover lg:min-h-[680px]">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative aspect-[3/4] h-full max-h-[min(92vh,1000px)] w-full max-w-[min(100%,800px)]">
                <AppImage
                  src={activeGeneration.output_url}
                  alt="Reference-guided campaign photo"
                  fill
                  sizes="(max-width: 1024px) 100vw, 800px"
                  className="object-contain"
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
            <span className="inline-flex items-center gap-2">
              {isGenerating ? <PakpushSpinner /> : null}
              {isGenerating ? "Generating..." : "Regenerate"}
            </span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={isDownloading}
            onClick={() =>
              download(
                activeGeneration.output_url!,
                downloadFilename(activeGeneration.id),
              )
            }
            className="w-full sm:w-auto"
          >
            <span className="inline-flex items-center gap-2">
              {isDownloading ? <PakpushSpinner tone="onSurface" /> : null}
              {isDownloading ? "Downloading..." : "Download"}
            </span>
          </Button>
        </div>
        <p className="text-center text-xs text-muted">
          Use the direction box on the right to describe changes before
          regenerating.
        </p>
        {downloadError ? (
          <p className="text-center text-xs text-red-600 dark:text-red-400">
            {downloadError}
          </p>
        ) : null}
      </div>
    );
  }

  const title = canGenerate
    ? "Ready to generate"
    : "Generate your reference shot";

  const description = canGenerate
    ? "Same scene as your reference, your model, your glasses."
    : !hasReference
      ? "Upload a fashion reference on the Reference step first."
      : !hasActiveModel
        ? "Select a model on the Model step, then return here."
        : !hasSelectedProduct
          ? "Select a product on the Product step, then return here."
          : "Complete all steps to generate.";

  return (
    <StudioEmptyState
      icon={<SparklesIcon />}
      title={title}
      description={description}
      className="min-h-[360px] flex-1"
    />
  );
}

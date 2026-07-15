"use client";

import { Button } from "@/components/ui/button";
import { ModelGenerationChangePrompt } from "@/features/model-generation/components/model-generation-change-prompt";
import { ModelGenerationUploadZone } from "@/features/model-generation/components/model-generation-upload-zone";
import {
  MODEL_GENERATION_MAX_SOURCE_PHOTOS,
} from "@/features/model-generation/constants";
import {
  selectCanAddMoreSources,
  selectHasSource,
  useModelGenerationStore,
} from "@/features/model-generation/store/model-generation-store";
import {
  getGenerationStatusLabel,
  isGenerationActive,
} from "@/features/generations/utils";
import { StudioEmptyState } from "@/features/studio/components/studio-empty-state";
import { studioIcons } from "@/features/studio/components/studio-icons";
import { useModelStudioGenerate } from "@/hooks/model-generations/use-model-studio-generate";
import { useDownloadImage } from "@/hooks/use-download-image";

function downloadFilename(generationId: string) {
  return `pakstudios-model-${generationId.slice(0, 8)}.webp`;
}

export function ModelGenerationWorkspace() {
  const hasSource = useModelGenerationStore(selectHasSource);
  const sources = useModelGenerationStore((state) => state.sources);
  const canAddMore = useModelGenerationStore(selectCanAddMoreSources);
  const removeSource = useModelGenerationStore((state) => state.removeSource);
  const clearSources = useModelGenerationStore((state) => state.clearSources);
  const {
    activeGeneration,
    canStart,
    error,
    isGenerating,
    startGeneration,
  } = useModelStudioGenerate();
  const {
    download,
    isDownloading,
    error: downloadError,
  } = useDownloadImage();
  const SparklesIcon = studioIcons.sparkles;

  const showResult =
    activeGeneration?.status === "completed" && !!activeGeneration.output_url;
  const showFailed = activeGeneration?.status === "failed";
  const showLoading =
    isGenerating ||
    (activeGeneration != null && isGenerationActive(activeGeneration.status));

  async function handleDownload() {
    if (!activeGeneration?.output_url) {
      return;
    }

    await download(
      activeGeneration.output_url,
      downloadFilename(activeGeneration.id),
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8">
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
            Model Generation
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Upload one or more photos of the same person. We match studio catalog
            quality — not the style model&apos;s face.
          </p>
        </div>

        {hasSource ? (
          <div className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <div className="grid flex-1 grid-cols-2 gap-3 bg-zinc-50 p-4 dark:bg-zinc-900/50 sm:grid-cols-2">
              {sources.map((source, index) => (
                <div
                  key={`${source.fileName}-${index}`}
                  className="relative overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={source.previewUrl}
                    alt={source.fileName}
                    className="aspect-[3/4] h-full w-full object-contain p-2"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-2 pb-2 pt-8">
                    <p className="truncate text-xs text-white">
                      {index === 0 ? "Primary · " : ""}
                      {source.fileName}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 shrink-0 px-2 text-white hover:bg-white/20 hover:text-white"
                      onClick={() => removeSource(index)}
                      disabled={isGenerating}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {sources.length} of {MODEL_GENERATION_MAX_SOURCE_PHOTOS}{" "}
                    photos
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    More angles help lock identity for a catalog-quality portrait.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canAddMore ? (
                    <ModelGenerationUploadZone variant="add" />
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearSources}
                    disabled={isGenerating}
                  >
                    Clear all
                  </Button>
                </div>
              </div>

              <ModelGenerationChangePrompt
                mode={showResult ? "regenerate" : "generate"}
              />

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  className="w-full sm:w-auto"
                  disabled={!canStart}
                  onClick={startGeneration}
                >
                  {isGenerating
                    ? "Generating..."
                    : showResult
                      ? "Regenerate"
                      : "Generate model"}
                </Button>
                {error ? (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    {error.message}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-h-[360px] flex-1 flex-col justify-center rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 sm:p-6">
            <ModelGenerationUploadZone />
          </div>
        )}
      </section>

      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="lg:pt-[3.25rem]">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
            Result
          </h2>
        </div>

        {showLoading ? (
          <StudioEmptyState
            className="min-h-[360px] flex-1"
            icon={<SparklesIcon />}
            title={getGenerationStatusLabel(
              activeGeneration?.status === "processing"
                ? "processing"
                : "pending",
            )}
            description="Creating your studio-ready model portrait. This usually takes a moment."
          />
        ) : showFailed ? (
          <StudioEmptyState
            className="min-h-[360px] flex-1"
            icon={<SparklesIcon />}
            title="Generation failed"
            description={
              activeGeneration?.error ??
              "Something went wrong. Please try again."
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
        ) : showResult && activeGeneration.output_url ? (
          <div className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <div className="relative min-h-[320px] flex-1 bg-zinc-50 dark:bg-zinc-900/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeGeneration.output_url}
                alt="Generated studio model portrait"
                className="absolute inset-0 h-full w-full object-contain p-4"
              />
            </div>
            <div className="space-y-3 border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Studio portrait ready
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Edit the direction on the left, then regenerate for another
                  take.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={isDownloading}
                  onClick={handleDownload}
                >
                  {isDownloading ? "Downloading..." : "Download"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!canStart}
                  onClick={startGeneration}
                >
                  Regenerate
                </Button>
              </div>
              {downloadError ? (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {downloadError}
                </p>
              ) : null}
            </div>
          </div>
        ) : (
          <StudioEmptyState
            className="min-h-[360px] flex-1"
            icon={<SparklesIcon />}
            title="Generated model"
            description={
              hasSource
                ? "Hit Generate model to create a studio portrait from your uploads."
                : "Upload one or more portraits on the left to get started."
            }
          />
        )}
      </section>
    </div>
  );
}

"use client";

import posthog from "posthog-js";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { AppImage } from "@/components/ui/app-image";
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
  return `pakpush-model-${generationId.slice(0, 8)}.webp`;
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

  function handleStartGeneration() {
    posthog.capture("model_generation_requested", {
      source_count: sources.length,
      is_regeneration: showResult,
    });
    startGeneration();
  }

  async function handleDownload() {
    if (!activeGeneration?.output_url) {
      return;
    }

    const downloaded = await download(
      activeGeneration.output_url,
      downloadFilename(activeGeneration.id),
    );
    if (downloaded) {
      posthog.capture("model_generation_downloaded");
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8">
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Model Generation
          </h1>
          <p className="mt-1 text-sm text-muted">
            Upload one or more photos of the same person. We match studio catalog
            quality — not the style model&apos;s face.
          </p>
        </div>

        {hasSource ? (
          <div className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-xl border border-border bg-surface">
            <div className="grid flex-1 grid-cols-2 gap-3 bg-hover p-4 sm:grid-cols-2">
              {sources.map((source, index) => (
                <div
                  key={`${source.fileName}-${index}`}
                  className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-border bg-surface"
                >
                  <AppImage
                    src={source.previewUrl}
                    alt={source.fileName}
                    fill
                    sizes="(max-width: 640px) 50vw, 240px"
                    className="object-contain p-2"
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

            <div className="space-y-3 border-t border-border px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {sources.length} of {MODEL_GENERATION_MAX_SOURCE_PHOTOS}{" "}
                    photos
                  </p>
                  <p className="text-xs text-muted">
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
                  onClick={handleStartGeneration}
                >
                  <span className="inline-flex items-center gap-2">
                    {isGenerating ? <PakpushSpinner /> : null}
                    {isGenerating
                      ? "Generating..."
                      : showResult
                        ? "Regenerate"
                        : "Generate model"}
                  </span>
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
          <div className="flex min-h-[360px] flex-1 flex-col justify-center rounded-xl border border-border bg-surface p-4 sm:p-6">
            <ModelGenerationUploadZone />
          </div>
        )}
      </section>

      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="lg:pt-[3.25rem]">
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">
            Result
          </h2>
        </div>

        {showLoading ? (
          <StudioEmptyState
            className="min-h-[360px] flex-1"
            icon={<PakpushSpinner className="size-8" tone="onSurface" />}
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
                onClick={handleStartGeneration}
              >
                Try again
              </Button>
            }
          />
        ) : showResult && activeGeneration.output_url ? (
          <div className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-xl border border-border bg-surface">
            <div className="relative min-h-[320px] flex-1 bg-hover">
              <AppImage
                src={activeGeneration.output_url}
                alt="Generated studio model portrait"
                fill
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-contain p-4"
              />
            </div>
            <div className="space-y-3 border-t border-border px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Studio portrait ready
                </p>
                <p className="text-xs text-muted">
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
                  <span className="inline-flex items-center gap-2">
                    {isDownloading ? <PakpushSpinner /> : null}
                    {isDownloading ? "Downloading..." : "Download"}
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!canStart}
                  onClick={handleStartGeneration}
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

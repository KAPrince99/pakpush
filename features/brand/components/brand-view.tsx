"use client";

import posthog from "posthog-js";
import { useCallback, useEffect, useState } from "react";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { arrivalClass } from "@/features/apps/arrival";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import type { OnModelBackgroundSceneId } from "@/features/on-model/background-scenes";
import { OnModelBackgroundScenes } from "@/features/on-model/components/on-model-background-scenes";
import { StudioBackgroundPresets } from "@/features/studio-shell/components/studio-background-presets";
import { StudioModelCard } from "@/features/studio-shell/components/studio-model-card";
import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";
import { StudioTourCompletionModal } from "@/features/studio-tour/components/studio-tour-completion-modal";
import { useTourExit } from "@/features/studio-tour/use-tour-exit";
import { useBrandSettings } from "@/hooks/brand/use-brand-settings";
import { useUpsertBrandSettings } from "@/hooks/brand/use-upsert-brand-settings";

const brandModels = IMAGE_REFERENCE_MODEL_IDS.flatMap((id) => {
  const model = MODEL_CATALOG.find((entry) => entry.id === id);
  return model ? [model] : [];
});

const BRAND_SAVED_COMPLETION = { title: "Saved" } as const;

export function BrandView() {
  const settingsQuery = useBrandSettings();
  const saveMutation = useUpsertBrandSettings();
  const { exiting, runWithExit } = useTourExit();

  const [backgroundPreset, setBackgroundPreset] =
    useState<StudioBackgroundPreset | null>(null);
  const [onModelBackgroundSceneId, setOnModelBackgroundSceneId] = useState<
    OnModelBackgroundSceneId | null
  >(null);
  const [modelId, setModelId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSavedModal, setShowSavedModal] = useState(false);

  useEffect(() => {
    if (!settingsQuery.data) {
      return;
    }

    setBackgroundPreset(settingsQuery.data.backgroundPreset);
    setOnModelBackgroundSceneId(settingsQuery.data.onModelBackgroundSceneId);
    setModelId(settingsQuery.data.modelId);
    setError(null);
  }, [settingsQuery.data]);

  const busy = settingsQuery.isPending || saveMutation.isPending;
  const dirty =
    backgroundPreset !== (settingsQuery.data?.backgroundPreset ?? null) ||
    onModelBackgroundSceneId !==
      (settingsQuery.data?.onModelBackgroundSceneId ?? null) ||
    modelId !== (settingsQuery.data?.modelId ?? null);

  function resetDraft() {
    setBackgroundPreset(settingsQuery.data?.backgroundPreset ?? null);
    setOnModelBackgroundSceneId(
      settingsQuery.data?.onModelBackgroundSceneId ?? null,
    );
    setModelId(settingsQuery.data?.modelId ?? null);
    setError(null);
    setShowSavedModal(false);
  }

  const dismissSavedModal = useCallback(() => {
    runWithExit(() => {
      setShowSavedModal(false);
    });
  }, [runWithExit]);

  async function handleSave() {
    setError(null);
    setShowSavedModal(false);

    try {
      await saveMutation.mutateAsync({
        backgroundPreset,
        onModelBackgroundSceneId,
        modelId,
      });
      posthog.capture("brand_settings_saved", {
        has_background_preset: Boolean(backgroundPreset),
        has_on_model_scene: Boolean(onModelBackgroundSceneId),
        has_house_model: Boolean(modelId),
      });
      setShowSavedModal(true);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save brand settings.",
      );
    }
  }

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white">
      <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <div
          className={`flex flex-wrap items-start justify-between gap-4 ${arrivalClass(1)}`}
        >
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Brand
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              House defaults for new Flat Lay, On-Model, and Image Reference
              sessions.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !dirty}
              onClick={resetDraft}
            >
              Reset
            </Button>
            <Button
              type="button"
              disabled={busy || settingsQuery.isError || !dirty}
              onClick={() => {
                void handleSave();
              }}
            >
              <span className="inline-flex items-center gap-2" aria-live="polite">
                {saveMutation.isPending ? <PakpushSpinner /> : null}
                {saveMutation.isPending ? "Saving…" : "Save"}
              </span>
            </Button>
          </div>
        </div>

        <div className={`mt-8 space-y-10 ${arrivalClass(2)}`}>
          {settingsQuery.isError ? (
            <p className="text-sm text-red-600">
              Couldn&apos;t load brand settings.{" "}
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() => {
                  void settingsQuery.refetch();
                }}
              >
                Retry
              </button>
            </p>
          ) : settingsQuery.isPending ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading brand">
              <div className="h-28 animate-pulse rounded-lg bg-hover" />
              <div className="h-56 animate-pulse rounded-lg bg-hover" />
            </div>
          ) : (
            <>
              <section className="space-y-3">
                <StudioBackgroundPresets
                  value={backgroundPreset}
                  disabled={busy}
                  size="lg"
                  onChange={(value) => {
                    setShowSavedModal(false);
                    setBackgroundPreset(value);
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs text-muted">
                    {backgroundPreset
                      ? onModelBackgroundSceneId
                        ? "Applied to new Flat Lay sessions. On-Model uses the scene below."
                        : "Applied to new Flat Lay and On-Model sessions."
                      : "Using each studio’s built-in default until you pick one."}
                  </p>
                  {backgroundPreset ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        setShowSavedModal(false);
                        setBackgroundPreset(null);
                      }}
                    >
                      Clear
                    </Button>
                  ) : null}
                </div>
              </section>

              <section className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    On-Model scenes
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Optional real-life default for new On-Model sessions only.
                    When set, this overrides the plain studio color for
                    On-Model.
                  </p>
                </div>
                <OnModelBackgroundScenes
                  value={onModelBackgroundSceneId}
                  disabled={busy}
                  showHeader={false}
                  onChange={(sceneId) => {
                    setShowSavedModal(false);
                    setOnModelBackgroundSceneId(sceneId);
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  {onModelBackgroundSceneId ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        setShowSavedModal(false);
                        setOnModelBackgroundSceneId(null);
                      }}
                    >
                      Clear scene
                    </Button>
                  ) : null}
                </div>
              </section>

              <section className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    House model
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Pre-selected in new On-Model and Image Reference sessions.
                  </p>
                </div>
                <div
                  role="radiogroup"
                  aria-label="House model"
                  className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
                >
                  {brandModels.map((model) => (
                    <StudioModelCard
                      key={model.id}
                      model={model}
                      size="lg"
                      isSelected={modelId === model.id}
                      onSelect={(id) => {
                        if (busy) {
                          return;
                        }
                        setShowSavedModal(false);
                        setModelId((current) => (current === id ? null : id));
                      }}
                    />
                  ))}
                </div>
                {modelId ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      setShowSavedModal(false);
                      setModelId(null);
                    }}
                  >
                    Clear model
                  </Button>
                ) : null}
              </section>
            </>
          )}

          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
      </div>

      {showSavedModal ? (
        <StudioTourCompletionModal
          content={BRAND_SAVED_COMPLETION}
          exiting={exiting}
          onAction={dismissSavedModal}
        />
      ) : null}
    </div>
  );
}

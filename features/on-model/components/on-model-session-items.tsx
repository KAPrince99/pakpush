"use client";

import { memo, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { getActiveModel } from "@/features/models/get-active-model";
import { getOnModelBackgroundScene } from "@/features/on-model/background-scenes";
import { openOnModelGarmentPicker } from "@/features/on-model/open-garment-picker";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { getStudioBackgroundPresetMeta } from "@/features/studio-shell/generation-options";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { StudioSelectionCard } from "@/features/studio-shell/components/studio-selection-card";
import { StudioSessionList } from "@/features/studio-shell/components/studio-session-list";
import { StudioSessionThumb } from "@/features/studio-shell/components/studio-session-thumb";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";
import { cn } from "@/lib/utils";

export const OnModelSessionItems = memo(function OnModelSessionItems() {
  const selectedModelId = useOnModelStore((state) => state.selectedModelId);
  const uploadedModel = useOnModelStore((state) => state.uploadedModel);
  const clearSelectedModel = useOnModelStore(
    (state) => state.clearSelectedModel,
  );
  const top = useOnModelStore((state) => state.top);
  const bottom = useOnModelStore((state) => state.bottom);
  const backgroundPreset = useOnModelStore((state) => state.backgroundPreset);
  const backgroundSceneId = useOnModelStore((state) => state.backgroundSceneId);
  const clearBackgroundPreset = useOnModelStore(
    (state) => state.clearBackgroundPreset,
  );
  const openBackgroundSheet = useOnModelStore(
    (state) => state.openBackgroundSheet,
  );
  const openModelSheet = useOnModelStore((state) => state.openModelSheet);
  const clearGarmentFront = useOnModelStore((state) => state.clearGarmentFront);
  const clearGarmentBack = useOnModelStore((state) => state.clearGarmentBack);
  const outputChoice = useOnModelStore((state) => state.outputChoice);
  const setOutputChoice = useOnModelStore((state) => state.setOutputChoice);
  const editSettingsSection = useOnModelStore(
    (state) => state.editSettingsSection,
  );
  const { hasGeneratedResult, isGenerating } = useOnModelStudioGenerate();
  const showEdit = hasGeneratedResult;
  const backgroundScene = getOnModelBackgroundScene(backgroundSceneId);
  const backgroundMeta = getStudioBackgroundPresetMeta(backgroundPreset);
  const backgroundName = backgroundScene?.label ?? backgroundMeta.label;
  const backgroundDetail = backgroundScene
    ? "Real-life scene"
    : "Studio backdrop";
  const photosChoice =
    outputChoice === "front_and_back" ? "Front and back" : "Front";
  const editModel = useCallback(() => {
    openModelSheet();
  }, [openModelSheet]);
  const editTop = useCallback(() => {
    openOnModelGarmentPicker("top");
  }, []);
  const editBottom = useCallback(() => {
    openOnModelGarmentPicker("bottom");
  }, []);
  const clearTopFront = useCallback(() => {
    clearGarmentFront("top");
  }, [clearGarmentFront]);
  const clearTopBack = useCallback(() => {
    clearGarmentBack("top");
  }, [clearGarmentBack]);
  const clearBottomFront = useCallback(() => {
    clearGarmentFront("bottom");
  }, [clearGarmentFront]);
  const clearBottomBack = useCallback(() => {
    clearGarmentBack("bottom");
  }, [clearGarmentBack]);
  const clearBackground = useCallback(() => {
    clearBackgroundPreset();
  }, [clearBackgroundPreset]);
  const editPhotos = useCallback(() => {
    editSettingsSection("photos");
  }, [editSettingsSection]);
  const clearPhotos = useCallback(() => {
    setOutputChoice("front");
  }, [setOutputChoice]);
  const modelCard = useMemo(() => {
    const activeModel = getActiveModel({ selectedModelId, uploadedModel });

    if (!activeModel) {
      return null;
    }

    return {
      name: activeModel.name,
      detail: activeModel.source === "upload" ? "Custom upload" : "Preset model",
      image:
        activeModel.source === "upload" ? (
          <StudioSessionThumb src={activeModel.imageUrl} alt={activeModel.name} />
        ) : (
          <StudioImage
            src={activeModel.imageUrl}
            alt={activeModel.name}
            fill
            sizes="64px"
            className="object-contain p-1"
          />
        ),
    };
  }, [selectedModelId, uploadedModel]);
  const topFrontImage = useMemo(
    () =>
      top.front ? (
        <StudioSessionThumb src={top.front.previewUrl} alt={top.front.fileName} />
      ) : null,
    [top.front],
  );
  const topBackImage = useMemo(
    () =>
      top.back ? (
        <StudioSessionThumb src={top.back.previewUrl} alt={top.back.fileName} />
      ) : null,
    [top.back],
  );
  const bottomFrontImage = useMemo(
    () =>
      bottom.front ? (
        <StudioSessionThumb
          src={bottom.front.previewUrl}
          alt={bottom.front.fileName}
        />
      ) : null,
    [bottom.front],
  );
  const bottomBackImage = useMemo(
    () =>
      bottom.back ? (
        <StudioSessionThumb
          src={bottom.back.previewUrl}
          alt={bottom.back.fileName}
        />
      ) : null,
    [bottom.back],
  );

  return (
    <StudioSessionList
      id="on-model-session-items"
      isGenerating={isGenerating}
    >
      {modelCard ? (
        <StudioSelectionCard
          label="Model"
          name={modelCard.name}
          detail={modelCard.detail}
          action={showEdit ? "edit" : "clear"}
          image={modelCard.image}
          onEdit={editModel}
          onClear={clearSelectedModel}
        />
      ) : null}
      {top.front && topFrontImage ? (
        <StudioSelectionCard
          label="Top front"
          name={top.front.fileName}
          detail="Ready"
          action={showEdit ? "edit" : "clear"}
          image={topFrontImage}
          onEdit={editTop}
          onClear={clearTopFront}
        />
      ) : null}
      {top.back && topBackImage ? (
        <StudioSelectionCard
          label="Top back"
          name={top.back.fileName}
          detail="Optional"
          action={showEdit ? "edit" : "clear"}
          image={topBackImage}
          onEdit={editTop}
          onClear={clearTopBack}
        />
      ) : null}
      {bottom.front && bottomFrontImage ? (
        <StudioSelectionCard
          label="Bottom front"
          name={bottom.front.fileName}
          detail="Ready"
          action={showEdit ? "edit" : "clear"}
          image={bottomFrontImage}
          onEdit={editBottom}
          onClear={clearBottomFront}
        />
      ) : null}
      {bottom.back && bottomBackImage ? (
        <StudioSelectionCard
          label="Bottom back"
          name={bottom.back.fileName}
          detail="Optional"
          action={showEdit ? "edit" : "clear"}
          image={bottomBackImage}
          onEdit={editBottom}
          onClear={clearBottomBack}
        />
      ) : null}
      <div className="flex min-h-[5.5rem] items-center gap-4 rounded-xl border border-border bg-surface px-4 py-2 shadow-sm">
        <p className="shrink-0 text-sm font-medium text-muted">Display</p>
        <p className="min-w-0 flex-1 text-center text-sm font-medium text-foreground">
          {photosChoice}
        </p>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`${showEdit ? "Edit" : "Clear"} ${photosChoice}`}
          onClick={showEdit ? editPhotos : clearPhotos}
          className="shrink-0"
        >
          {showEdit ? "Edit" : "Clear"}
        </Button>
      </div>
      <StudioSelectionCard
        label="Background"
        name={backgroundName}
        detail={backgroundDetail}
        action={showEdit ? "edit" : "clear"}
        image={
          backgroundScene ? (
            <StudioSessionThumb
              src={backgroundScene.imageSrc}
              alt={backgroundScene.label}
            />
          ) : (
            <span
              aria-hidden="true"
              className={cn("absolute inset-0 border border-border")}
              style={{ backgroundColor: backgroundMeta.swatch }}
            />
          )
        }
        onEdit={openBackgroundSheet}
        onClear={clearBackground}
      />
    </StudioSessionList>
  );
});


"use client";

import { memo, useCallback, useMemo } from "react";
import { getActiveModel } from "@/features/models/get-active-model";
import { openImageReferenceGarmentPicker } from "@/features/image-reference/open-garment-picker";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { StudioSelectionCard } from "@/features/studio-shell/components/studio-selection-card";
import { StudioSessionList } from "@/features/studio-shell/components/studio-session-list";
import { StudioSessionThumb } from "@/features/studio-shell/components/studio-session-thumb";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

export const ImageReferenceSessionItems = memo(
  function ImageReferenceSessionItems() {
    const reference = useImageReferenceStore((state) => state.reference);
    const clearReference = useImageReferenceStore(
      (state) => state.clearReference,
    );
    const selectedModelId = useImageReferenceStore(
      (state) => state.selectedModelId,
    );
    const uploadedModel = useImageReferenceStore(
      (state) => state.uploadedModel,
    );
    const clearSelectedModel = useImageReferenceStore(
      (state) => state.clearSelectedModel,
    );
    const top = useImageReferenceStore((state) => state.top);
    const bottom = useImageReferenceStore((state) => state.bottom);
    const clearGarmentFront = useImageReferenceStore(
      (state) => state.clearGarmentFront,
    );
    const clearGarmentBack = useImageReferenceStore(
      (state) => state.clearGarmentBack,
    );
    const editSettingsSection = useImageReferenceStore(
      (state) => state.editSettingsSection,
    );
    const openModelSheet = useImageReferenceStore(
      (state) => state.openModelSheet,
    );
    const { hasGeneratedResult, isGenerating } =
      useImageReferenceStudioGenerate();
    const showEdit = hasGeneratedResult;
    const editPhoto = useCallback(() => {
      editSettingsSection("reference");
    }, [editSettingsSection]);
    const editModel = useCallback(() => {
      openModelSheet();
    }, [openModelSheet]);
    const editTop = useCallback(() => {
      openImageReferenceGarmentPicker("top");
    }, []);
    const editBottom = useCallback(() => {
      openImageReferenceGarmentPicker("bottom");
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
    const referenceImage = useMemo(
      () =>
        reference ? (
          <StudioSessionThumb
            src={reference.previewUrl}
            alt={reference.fileName}
          />
        ) : null,
      [reference],
    );
    const modelCard = useMemo(() => {
      const activeModel = getActiveModel({ selectedModelId, uploadedModel });

      if (!activeModel) {
        return null;
      }

      return {
        name: activeModel.name,
        detail:
          activeModel.source === "upload" ? "Custom upload" : "Preset model",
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
          <StudioSessionThumb
            src={top.front.previewUrl}
            alt={top.front.fileName}
          />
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
        id="image-reference-session-items"
        isGenerating={isGenerating}
      >
        {reference && referenceImage ? (
          <StudioSelectionCard
            label="Photo"
            name={reference.fileName}
            detail="Scene lock"
            action={showEdit ? "edit" : "clear"}
            image={referenceImage}
            onEdit={editPhoto}
            onClear={clearReference}
          />
        ) : null}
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
            detail={top.front.confirmed ? "Ready" : "Not confirmed"}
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
            detail={bottom.front.confirmed ? "Ready" : "Not confirmed"}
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
      </StudioSessionList>
    );
  },
);

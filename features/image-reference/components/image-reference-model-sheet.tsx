"use client";

import { memo } from "react";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { ImageReferenceModelUploadZone } from "@/features/image-reference/components/image-reference-model-upload-zone";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioModelSheet } from "@/features/studio-shell/components/studio-model-sheet";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

const imageReferenceModels = IMAGE_REFERENCE_MODEL_IDS.flatMap((id) => {
  const model = MODEL_CATALOG.find((entry) => entry.id === id);
  return model ? [model] : [];
});

export const ImageReferenceModelSheet = memo(function ImageReferenceModelSheet() {
  const open = useImageReferenceStore((state) => state.modelSheetOpen);
  const selectedModelId = useImageReferenceStore(
    (state) => state.selectedModelId,
  );
  const uploadedModel = useImageReferenceStore((state) => state.uploadedModel);
  const setSelectedModelId = useImageReferenceStore(
    (state) => state.setSelectedModelId,
  );
  const setUploadedModel = useImageReferenceStore(
    (state) => state.setUploadedModel,
  );
  const closeModelSheet = useImageReferenceStore(
    (state) => state.closeModelSheet,
  );
  const { isGenerating } = useImageReferenceStudioGenerate();

  function handleSelect(modelId: string) {
    if (isGenerating) {
      return;
    }

    const wasSelected =
      selectedModelId === modelId && uploadedModel === null;
    setSelectedModelId(modelId);

    if (!wasSelected) {
      closeModelSheet();
    }
  }

  function handleUploaded(
    file: Parameters<typeof setUploadedModel>[0],
  ) {
    if (isGenerating) {
      return;
    }

    setUploadedModel(file);
    closeModelSheet();
  }

  return (
    <StudioModelSheet
      open={open}
      models={imageReferenceModels}
      selectedModelId={selectedModelId}
      hasUpload={Boolean(uploadedModel)}
      onSelect={handleSelect}
      onClose={closeModelSheet}
      uploadZone={
        <ImageReferenceModelUploadZone onUploaded={handleUploaded} />
      }
    />
  );
});

"use client";

import { memo } from "react";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { OnModelModelUploadZone } from "@/features/on-model/components/on-model-model-upload-zone";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioModelSheet } from "@/features/studio-shell/components/studio-model-sheet";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

const onModelModels = IMAGE_REFERENCE_MODEL_IDS.flatMap((id) => {
  const model = MODEL_CATALOG.find((entry) => entry.id === id);
  return model ? [model] : [];
});

export const OnModelModelSheet = memo(function OnModelModelSheet() {
  const open = useOnModelStore((state) => state.modelSheetOpen);
  const selectedModelId = useOnModelStore((state) => state.selectedModelId);
  const uploadedModel = useOnModelStore((state) => state.uploadedModel);
  const setSelectedModelId = useOnModelStore(
    (state) => state.setSelectedModelId,
  );
  const setUploadedModel = useOnModelStore((state) => state.setUploadedModel);
  const closeModelSheet = useOnModelStore((state) => state.closeModelSheet);
  const { isGenerating } = useOnModelStudioGenerate();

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
      models={onModelModels}
      selectedModelId={selectedModelId}
      hasUpload={Boolean(uploadedModel)}
      onSelect={handleSelect}
      onClose={closeModelSheet}
      uploadZone={<OnModelModelUploadZone onUploaded={handleUploaded} />}
    />
  );
});

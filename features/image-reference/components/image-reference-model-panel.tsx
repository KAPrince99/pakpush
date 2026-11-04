"use client";

import { memo } from "react";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { ImageReferenceModelUploadZone } from "@/features/image-reference/components/image-reference-model-upload-zone";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioModelPanel } from "@/features/studio-shell/components/studio-model-panel";

const imageReferenceModels = IMAGE_REFERENCE_MODEL_IDS.flatMap((id) => {
  const model = MODEL_CATALOG.find((entry) => entry.id === id);
  return model ? [model] : [];
});

export const ImageReferenceModelPanel = memo(function ImageReferenceModelPanel() {
  const selectedModelId = useImageReferenceStore(
    (state) => state.selectedModelId,
  );
  const uploadedModel = useImageReferenceStore((state) => state.uploadedModel);
  const setSelectedModelId = useImageReferenceStore(
    (state) => state.setSelectedModelId,
  );

  return (
    <StudioModelPanel
      helperText="Optional. Skip to keep the person in the photo."
      models={imageReferenceModels}
      selectedModelId={selectedModelId}
      hasUpload={Boolean(uploadedModel)}
      onSelect={setSelectedModelId}
      uploadZone={<ImageReferenceModelUploadZone />}
    />
  );
});

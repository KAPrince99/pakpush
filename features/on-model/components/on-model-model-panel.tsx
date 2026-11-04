"use client";

import { memo } from "react";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { OnModelModelUploadZone } from "@/features/on-model/components/on-model-model-upload-zone";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioModelPanel } from "@/features/studio-shell/components/studio-model-panel";

const onModelModels = IMAGE_REFERENCE_MODEL_IDS.flatMap((id) => {
  const model = MODEL_CATALOG.find((entry) => entry.id === id);
  return model ? [model] : [];
});

export const OnModelModelPanel = memo(function OnModelModelPanel() {
  const selectedModelId = useOnModelStore((state) => state.selectedModelId);
  const uploadedModel = useOnModelStore((state) => state.uploadedModel);
  const setSelectedModelId = useOnModelStore(
    (state) => state.setSelectedModelId,
  );

  return (
    <StudioModelPanel
      helperText="Required. This person wears the clothes."
      models={onModelModels}
      selectedModelId={selectedModelId}
      hasUpload={Boolean(uploadedModel)}
      onSelect={setSelectedModelId}
      uploadZone={<OnModelModelUploadZone />}
    />
  );
});

"use client";

import { memo } from "react";
import { StudioModelCard } from "@/features/studio-shell/components/studio-model-card";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import type { Model } from "@/features/models/types";

export const ImageReferenceModelCard = memo(function ImageReferenceModelCard({
  model,
}: {
  model: Model;
}) {
  const selectedModelId = useImageReferenceStore(
    (state) => state.selectedModelId,
  );
  const uploadedModel = useImageReferenceStore((state) => state.uploadedModel);
  const setSelectedModelId = useImageReferenceStore(
    (state) => state.setSelectedModelId,
  );

  return (
    <StudioModelCard
      model={model}
      isSelected={!uploadedModel && selectedModelId === model.id}
      onSelect={setSelectedModelId}
    />
  );
});

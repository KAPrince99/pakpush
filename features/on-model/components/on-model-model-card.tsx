"use client";

import { memo } from "react";
import { StudioModelCard } from "@/features/studio-shell/components/studio-model-card";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import type { Model } from "@/features/models/types";

export const OnModelModelCard = memo(function OnModelModelCard({
  model,
}: {
  model: Model;
}) {
  const selectedModelId = useOnModelStore((state) => state.selectedModelId);
  const uploadedModel = useOnModelStore((state) => state.uploadedModel);
  const setSelectedModelId = useOnModelStore(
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

"use client";

import { memo, useState } from "react";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { ImageReferenceModelCard } from "@/features/image-reference/components/image-reference-model-card";
import { ImageReferenceModelUploadZone } from "@/features/image-reference/components/image-reference-model-upload-zone";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import {
  ModelViewTabs,
  type ModelView,
} from "@/features/studio/components/model-view-tabs";

const imageReferenceModels = IMAGE_REFERENCE_MODEL_IDS.flatMap((id) => {
  const model = MODEL_CATALOG.find((entry) => entry.id === id);
  return model ? [model] : [];
});

export const ImageReferenceModelPanel = memo(function ImageReferenceModelPanel() {
  const [view, setView] = useState<ModelView>("models");

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">
        Optional. Skip to keep the person in the photo.
      </p>
      <ModelViewTabs value={view} onChange={setView} />
      {view === "models" ? (
        <div className="grid grid-cols-2 gap-2">
          {imageReferenceModels.map((model) => (
            <ImageReferenceModelCard key={model.id} model={model} />
          ))}
        </div>
      ) : (
        <ImageReferenceModelUploadZone />
      )}
    </div>
  );
});

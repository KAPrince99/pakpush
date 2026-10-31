"use client";

import { memo, useState } from "react";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { OnModelModelCard } from "@/features/on-model/components/on-model-model-card";
import { OnModelModelUploadZone } from "@/features/on-model/components/on-model-model-upload-zone";
import {
  ModelViewTabs,
  type ModelView,
} from "@/features/studio/components/model-view-tabs";

const onModelModels = IMAGE_REFERENCE_MODEL_IDS.flatMap((id) => {
  const model = MODEL_CATALOG.find((entry) => entry.id === id);
  return model ? [model] : [];
});

export const OnModelModelPanel = memo(function OnModelModelPanel() {
  const [view, setView] = useState<ModelView>("models");

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">Required. This person wears the clothes.</p>
      <ModelViewTabs value={view} onChange={setView} />
      {view === "models" ? (
        <div className="grid grid-cols-2 gap-2">
          {onModelModels.map((model) => (
            <OnModelModelCard key={model.id} model={model} />
          ))}
        </div>
      ) : (
        <OnModelModelUploadZone />
      )}
    </div>
  );
});

"use client";

import { useState } from "react";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { OutfitModelCard } from "@/features/outfit-reference/components/outfit-model-card";
import { OutfitModelUploadZone } from "@/features/outfit-reference/components/outfit-model-upload-zone";
import { OUTFIT_MODEL_IDS } from "@/features/outfit-reference/constants";
import {
  ModelViewTabs,
  type ModelView,
} from "@/features/studio/components/model-view-tabs";

const outfitModels = OUTFIT_MODEL_IDS.flatMap((id) => {
  const model = MODEL_CATALOG.find((entry) => entry.id === id);
  return model ? [model] : [];
});

export function OutfitModelPanel() {
  const [view, setView] = useState<ModelView>("models");

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">
        Optional. Skip to keep the person in the photo.
      </p>
      <ModelViewTabs value={view} onChange={setView} />
      {view === "models" ? (
        <div className="grid grid-cols-2 gap-2">
          {outfitModels.map((model) => (
            <OutfitModelCard key={model.id} model={model} />
          ))}
        </div>
      ) : (
        <OutfitModelUploadZone />
      )}
    </div>
  );
}

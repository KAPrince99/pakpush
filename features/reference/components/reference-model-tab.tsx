"use client";

import { useState } from "react";
import { ReferenceModelCard } from "@/features/reference/components/reference-model-card";
import { ReferenceModelUploadZone } from "@/features/reference/components/reference-model-upload-zone";
import { ReferenceSelectionBar } from "@/features/reference/components/reference-selection-bar";
import {
  ModelViewTabs,
  type ModelView,
} from "@/features/studio/components/model-view-tabs";
import { useModelCatalog } from "@/hooks/user-models/use-model-catalog";

export function ReferenceModelTab() {
  const [view, setView] = useState<ModelView>("models");
  const { models } = useModelCatalog();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ModelViewTabs value={view} onChange={setView} />
      <ReferenceSelectionBar />

      <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-6">
        {view === "models" ? (
          <div className="mx-auto grid w-full max-w-5xl grid-cols-5 gap-2 sm:max-w-6xl sm:gap-3">
            {models.map((model) => (
              <ReferenceModelCard key={model.id} model={model} />
            ))}
          </div>
        ) : (
          <ReferenceModelUploadZone fullPage />
        )}
      </div>
    </div>
  );
}

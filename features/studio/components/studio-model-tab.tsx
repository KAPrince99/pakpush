"use client";

import { useState } from "react";
import { ModelCatalog } from "@/features/studio/components/model-catalog";
import {
  ModelViewTabs,
  type ModelView,
} from "@/features/studio/components/model-view-tabs";
import { ModelUploadZone } from "@/features/studio/components/model-upload-zone";
import { StudioSelectionBar } from "@/features/studio/components/studio-selection-bar";

export function StudioModelTab() {
  const [view, setView] = useState<ModelView>("models");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ModelViewTabs value={view} onChange={setView} />
      <StudioSelectionBar />

      <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-6">
        {view === "models" ? (
          <ModelCatalog />
        ) : (
          <ModelUploadZone fullPage />
        )}
      </div>
    </div>
  );
}

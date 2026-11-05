"use client";

import { memo, useState, type ReactNode } from "react";
import type { Model } from "@/features/models/types";
import { StudioModelCard } from "@/features/studio-shell/components/studio-model-card";
import {
  ModelViewTabs,
  type ModelView,
} from "@/features/studio/components/model-view-tabs";

export const StudioModelPanel = memo(function StudioModelPanel({
  helperText,
  models,
  selectedModelId,
  hasUpload,
  onSelect,
  uploadZone,
}: {
  helperText?: string;
  models: readonly Model[];
  selectedModelId: string | null;
  hasUpload: boolean;
  onSelect: (id: string) => void;
  uploadZone: ReactNode;
}) {
  const [view, setView] = useState<ModelView>("models");

  return (
    <div className="space-y-3">
      {helperText ? <p className="text-xs text-muted">{helperText}</p> : null}
      <ModelViewTabs value={view} onChange={setView} />
      {view === "models" ? (
        <div className="grid grid-cols-2 gap-2">
          {models.map((model) => (
            <StudioModelCard
              key={model.id}
              model={model}
              isSelected={!hasUpload && selectedModelId === model.id}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : (
        uploadZone
      )}
    </div>
  );
});

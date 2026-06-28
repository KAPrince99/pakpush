"use client";

import { MODEL_CATALOG } from "@/features/models/catalog";
import { ModelCard } from "@/features/studio/components/model-card";

export function ModelCatalog() {
  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-5 gap-2 sm:max-w-6xl sm:gap-3">
      {MODEL_CATALOG.map((model) => (
        <ModelCard key={model.id} model={model} compact />
      ))}
    </div>
  );
}

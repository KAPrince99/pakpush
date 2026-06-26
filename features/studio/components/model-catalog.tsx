"use client";

import { MODEL_CATALOG } from "@/features/models/catalog";
import { ModelCard } from "@/features/studio/components/model-card";

export function ModelCatalog() {
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        Preset models
      </p>
      <div className="grid grid-cols-2 gap-3">
        {MODEL_CATALOG.map((model) => (
          <ModelCard key={model.id} model={model} />
        ))}
      </div>
    </div>
  );
}

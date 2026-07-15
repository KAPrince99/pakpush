"use client";

import { ModelCard } from "@/features/studio/components/model-card";
import { useModelCatalog } from "@/hooks/user-models/use-model-catalog";

export function ModelCatalog() {
  const { models } = useModelCatalog();

  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-5 gap-2 sm:max-w-6xl sm:gap-3">
      {models.map((model) => (
        <ModelCard key={model.id} model={model} compact />
      ))}
    </div>
  );
}

"use client";

import { useCreateModelGeneration } from "@/hooks/model-generations/use-create-model-generation";
import { useModelGeneration } from "@/hooks/model-generations/use-model-generation";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { isGenerationActive } from "@/features/generations/utils";
import {
  selectHasSource,
  useModelGenerationStore,
} from "@/features/model-generation/store/model-generation-store";

export function useModelStudioGenerate() {
  const hasSource = useModelGenerationStore(selectHasSource);
  const sources = useModelGenerationStore((state) => state.sources);
  const changePrompt = useModelGenerationStore((state) => state.changePrompt);
  const activeGenerationId = useModelGenerationStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useModelGenerationStore(
    (state) => state.setActiveGenerationId,
  );

  const createGeneration = useCreateModelGeneration();
  const { data: activeGeneration } = useModelGeneration(activeGenerationId);
  useInvalidateUsageOnSettle(activeGenerationId, activeGeneration?.status);
  useInvalidateLibraryOnSettle(activeGenerationId, activeGeneration?.status);

  const isGenerating =
    createGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const canStart = hasSource && !isGenerating;
  const userPrompt = changePrompt.trim() || undefined;

  function startGeneration() {
    if (!canStart || sources.length === 0) {
      return;
    }

    createGeneration.mutate(
      {
        sourceFiles: sources.map((source) => source.file),
        userPrompt,
      },
      {
        onSuccess: (generation) => {
          setActiveGenerationId(generation.id);
        },
      },
    );
  }

  return {
    activeGeneration,
    activeGenerationId,
    canStart,
    error: createGeneration.error,
    isGenerating,
    startGeneration,
  };
}

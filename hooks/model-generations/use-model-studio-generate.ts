"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateModelGeneration } from "@/hooks/model-generations/use-create-model-generation";
import { useModelGeneration } from "@/hooks/model-generations/use-model-generation";
import { isGenerationActive } from "@/features/generations/utils";
import {
  selectHasSource,
  useModelGenerationStore,
} from "@/features/model-generation/store/model-generation-store";
import { libraryKeys } from "@/lib/query/keys";

export function useModelStudioGenerate() {
  const queryClient = useQueryClient();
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

  const isGenerating =
    createGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const canStart = hasSource && !isGenerating;
  const userPrompt = changePrompt.trim() || undefined;

  useEffect(() => {
    if (activeGeneration?.status === "completed") {
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
    }
  }, [activeGeneration?.status, queryClient]);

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

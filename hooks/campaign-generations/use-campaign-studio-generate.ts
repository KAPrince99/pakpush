"use client";

import { useCreateCampaignGeneration } from "@/hooks/campaign-generations/use-create-campaign-generation";
import { useCampaignGeneration } from "@/hooks/campaign-generations/use-campaign-generation";
import { isGenerationActive } from "@/features/generations/utils";
import {
  selectCanGenerate,
  useCampaignStore,
} from "@/features/campaign/store/campaign-store";

export function useCampaignStudioGenerate() {
  const canGenerate = useCampaignStore(selectCanGenerate);
  const reference = useCampaignStore((state) => state.reference);
  const selectedProductId = useCampaignStore(
    (state) => state.selectedProductId,
  );
  const changePrompt = useCampaignStore((state) => state.changePrompt);
  const activeGenerationId = useCampaignStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useCampaignStore(
    (state) => state.setActiveGenerationId,
  );

  const createGeneration = useCreateCampaignGeneration();
  const { data: activeGeneration } = useCampaignGeneration(activeGenerationId);

  const isGenerating =
    createGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const canStart = canGenerate && !isGenerating;
  const userPrompt = changePrompt.trim() || undefined;

  function startGeneration() {
    if (!canStart || !selectedProductId || !reference) {
      return;
    }

    createGeneration.mutate(
      {
        referenceFile: reference.file,
        productRef: selectedProductId,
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
    regenerate: startGeneration,
    startGeneration,
  };
}

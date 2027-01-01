"use client";

import { useCreateCampaignGeneration } from "@/hooks/campaign-generations/use-create-campaign-generation";
import { useCampaignGeneration } from "@/hooks/campaign-generations/use-campaign-generation";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { isGenerationActive } from "@/features/generations/utils";
import {
  selectCanGenerate,
  useCampaignStore,
} from "@/features/campaign/store/campaign-store";
import type { CreateCampaignGenerationActionInput } from "@/schemas/campaign/campaign-generation.schema";

export function useCampaignStudioGenerate() {
  const canGenerate = useCampaignStore(selectCanGenerate);
  const reference = useCampaignStore((state) => state.reference);
  const selectedProductId = useCampaignStore(
    (state) => state.selectedProductId,
  );
  const uploadedProduct = useCampaignStore((state) => state.uploadedProduct);
  const changePrompt = useCampaignStore((state) => state.changePrompt);
  const activeGenerationId = useCampaignStore(
    (state) => state.activeGenerationId,
  );
  const setActiveGenerationId = useCampaignStore(
    (state) => state.setActiveGenerationId,
  );

  const createGeneration = useCreateCampaignGeneration();
  const { data: activeGeneration } = useCampaignGeneration(activeGenerationId);
  useInvalidateUsageOnSettle(activeGenerationId, activeGeneration?.status);
  useInvalidateLibraryOnSettle(activeGenerationId, activeGeneration?.status);

  const isGenerating =
    createGeneration.isPending ||
    (activeGeneration ? isGenerationActive(activeGeneration.status) : false);

  const canStart = canGenerate && !isGenerating;
  const userPrompt = changePrompt.trim() || undefined;

  function startGeneration() {
    if (!canStart || !reference) {
      return;
    }

    let input: CreateCampaignGenerationActionInput | null = null;

    if (uploadedProduct) {
      input = {
        referenceFile: reference.file,
        productSource: "upload",
        productFile: uploadedProduct.file,
        userPrompt,
      };
    } else if (selectedProductId) {
      input = {
        referenceFile: reference.file,
        productSource: "preset",
        productRef: selectedProductId,
        userPrompt,
      };
    }

    if (!input) {
      return;
    }

    createGeneration.mutate(input, {
      onSuccess: (generation) => {
        setActiveGenerationId(generation.id);
      },
    });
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

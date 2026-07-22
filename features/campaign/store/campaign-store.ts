import { create } from "zustand";
import {
  DEFAULT_CAMPAIGN_STEP,
  type CampaignStepId,
} from "@/features/campaign/constants";
import type { UploadedCampaignReference } from "@/features/campaign/types";

type CampaignStore = {
  activeStep: CampaignStepId;
  reference: UploadedCampaignReference | null;
  selectedProductId: string | null;
  activeGenerationId: string | null;
  changePrompt: string;
  setActiveStep: (step: CampaignStepId) => void;
  setReference: (reference: UploadedCampaignReference) => void;
  clearReference: () => void;
  setSelectedProductId: (productId: string) => void;
  clearSelectedProduct: () => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setChangePrompt: (prompt: string) => void;
};

function revokeBlobPreview(url: string | undefined) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

export const useCampaignStore = create<CampaignStore>((set, get) => ({
  activeStep: DEFAULT_CAMPAIGN_STEP,
  reference: null,
  selectedProductId: null,
  activeGenerationId: null,
  changePrompt: "",
  setActiveStep: (step) => set({ activeStep: step }),
  setReference: (reference) => {
    revokeBlobPreview(get().reference?.previewUrl);
    set({ reference });
  },
  clearReference: () => {
    revokeBlobPreview(get().reference?.previewUrl);
    set({ reference: null });
  },
  setSelectedProductId: (productId) => set({ selectedProductId: productId }),
  clearSelectedProduct: () => set({ selectedProductId: null }),
  setActiveGenerationId: (generationId) =>
    set({ activeGenerationId: generationId }),
  setChangePrompt: (prompt) => set({ changePrompt: prompt }),
}));

export const selectHasReference = (state: CampaignStore) =>
  state.reference !== null;

export const selectHasSelectedProduct = (state: CampaignStore) =>
  state.selectedProductId !== null;

export const selectCanGenerate = (state: CampaignStore) =>
  state.reference !== null && state.selectedProductId !== null;

export const selectCanAdvanceFromStep = (state: CampaignStore) => {
  switch (state.activeStep) {
    case "reference":
      return state.reference !== null;
    case "product":
      return state.selectedProductId !== null;
    default:
      return false;
  }
};

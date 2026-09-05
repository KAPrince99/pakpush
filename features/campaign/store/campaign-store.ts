import { create } from "zustand";
import {
  DEFAULT_CAMPAIGN_STEP,
  type CampaignStepId,
} from "@/features/campaign/constants";
import type { UploadedCampaignReference } from "@/features/campaign/types";
import { hasActiveProduct } from "@/features/products/get-active-product";
import type { UploadedProduct } from "@/features/products/types";

type CampaignStore = {
  activeStep: CampaignStepId;
  reference: UploadedCampaignReference | null;
  selectedProductId: string | null;
  uploadedProduct: UploadedProduct | null;
  activeGenerationId: string | null;
  changePrompt: string;
  setActiveStep: (step: CampaignStepId) => void;
  setReference: (reference: UploadedCampaignReference) => void;
  clearReference: () => void;
  setSelectedProductId: (productId: string) => void;
  setUploadedProduct: (product: UploadedProduct) => void;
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
  uploadedProduct: null,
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
  setSelectedProductId: (productId) => {
    revokeBlobPreview(get().uploadedProduct?.previewUrl);
    set({
      selectedProductId: productId,
      uploadedProduct: null,
    });
  },
  setUploadedProduct: (product) => {
    revokeBlobPreview(get().uploadedProduct?.previewUrl);
    set({
      uploadedProduct: product,
      selectedProductId: null,
    });
  },
  clearSelectedProduct: () => {
    revokeBlobPreview(get().uploadedProduct?.previewUrl);
    set({
      selectedProductId: null,
      uploadedProduct: null,
    });
  },
  setActiveGenerationId: (generationId) =>
    set({ activeGenerationId: generationId }),
  setChangePrompt: (prompt) => set({ changePrompt: prompt }),
}));

export const selectHasReference = (state: CampaignStore) =>
  state.reference !== null;

export const selectHasSelectedProduct = (state: CampaignStore) =>
  hasActiveProduct(state);

export const selectCanGenerate = (state: CampaignStore) =>
  state.reference !== null && hasActiveProduct(state);

export const selectCanAdvanceFromStep = (state: CampaignStore) => {
  switch (state.activeStep) {
    case "reference":
      return state.reference !== null;
    case "product":
      return hasActiveProduct(state);
    default:
      return false;
  }
};

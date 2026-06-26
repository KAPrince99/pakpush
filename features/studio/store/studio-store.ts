import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import { hasActiveModel } from "@/features/models/get-active-model";
import {
  DEFAULT_STUDIO_STEP,
  type StudioStepId,
} from "@/features/studio/constants";

type StudioStore = {
  activeStep: StudioStepId;
  selectedProductId: string | null;
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  setActiveStep: (step: StudioStepId) => void;
  setSelectedProductId: (productId: string) => void;
  clearSelectedProduct: () => void;
  setSelectedModelId: (modelId: string) => void;
  setUploadedModel: (model: UploadedModel) => void;
  clearSelectedModel: () => void;
};

function revokeUploadedModelPreview(model: UploadedModel | null) {
  if (model?.previewUrl.startsWith("blob:")) {
    URL.revokeObjectURL(model.previewUrl);
  }
}

export const useStudioStore = create<StudioStore>((set, get) => ({
  activeStep: DEFAULT_STUDIO_STEP,
  selectedProductId: null,
  selectedModelId: null,
  uploadedModel: null,
  setActiveStep: (step) => set({ activeStep: step }),
  setSelectedProductId: (productId) => set({ selectedProductId: productId }),
  clearSelectedProduct: () => set({ selectedProductId: null }),
  setSelectedModelId: (modelId) => {
    const previousUpload = get().uploadedModel;
    revokeUploadedModelPreview(previousUpload);

    set({
      selectedModelId: modelId,
      uploadedModel: null,
    });
  },
  setUploadedModel: (model) => {
    const previousUpload = get().uploadedModel;
    revokeUploadedModelPreview(previousUpload);

    set({
      uploadedModel: model,
      selectedModelId: null,
    });
  },
  clearSelectedModel: () => {
    const previousUpload = get().uploadedModel;
    revokeUploadedModelPreview(previousUpload);

    set({
      selectedModelId: null,
      uploadedModel: null,
    });
  },
}));

export const selectSelectedProductId = (state: StudioStore) =>
  state.selectedProductId;

export const selectHasSelectedProduct = (state: StudioStore) =>
  state.selectedProductId !== null;

export const selectHasActiveModel = (state: StudioStore) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: StudioStore) =>
  state.selectedProductId !== null && hasActiveModel(state);

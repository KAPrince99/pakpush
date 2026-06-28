import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import { hasActiveModel } from "@/features/models/get-active-model";
import {
  DEFAULT_STUDIO_STEP,
  type StudioStepId,
} from "@/features/studio/constants";
import type { GenerationAngle } from "@/features/generations/constants";
import { DEFAULT_GENERATION_ANGLE } from "@/features/generations/constants";

type StudioStore = {
  activeStep: StudioStepId;
  selectedProductId: string | null;
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  activeGenerationId: string | null;
  selectedGenerationAngle: GenerationAngle;
  setActiveStep: (step: StudioStepId) => void;
  setSelectedProductId: (productId: string) => void;
  clearSelectedProduct: () => void;
  setSelectedModelId: (modelId: string) => void;
  setUploadedModel: (model: UploadedModel) => void;
  clearSelectedModel: () => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setSelectedGenerationAngle: (angle: GenerationAngle) => void;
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
  activeGenerationId: null,
  selectedGenerationAngle: DEFAULT_GENERATION_ANGLE,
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
  setActiveGenerationId: (generationId) =>
    set({
      activeGenerationId: generationId,
      selectedGenerationAngle: DEFAULT_GENERATION_ANGLE,
    }),
  setSelectedGenerationAngle: (angle) =>
    set({ selectedGenerationAngle: angle }),
}));

export const selectSelectedProductId = (state: StudioStore) =>
  state.selectedProductId;

export const selectHasSelectedProduct = (state: StudioStore) =>
  state.selectedProductId !== null;

export const selectHasActiveModel = (state: StudioStore) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: StudioStore) =>
  state.selectedProductId !== null && hasActiveModel(state);

export const selectCanAdvanceFromStep = (state: StudioStore) => {
  switch (state.activeStep) {
    case "model":
      return hasActiveModel(state);
    case "product":
      return state.selectedProductId !== null;
    default:
      return false;
  }
};

import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import { hasActiveModel } from "@/features/models/get-active-model";
import { hasActiveProduct } from "@/features/products/get-active-product";
import type { UploadedProduct } from "@/features/products/types";
import {
  DEFAULT_STUDIO_STEP,
  type StudioStepId,
} from "@/features/studio/constants";
import type { UploadedClothing } from "@/features/studio/types";
import type { GenerationAngle } from "@/features/generations/constants";
import { DEFAULT_GENERATION_ANGLE } from "@/features/generations/constants";

type StudioStore = {
  activeStep: StudioStepId;
  selectedProductId: string | null;
  uploadedProduct: UploadedProduct | null;
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  uploadedClothing: UploadedClothing | null;
  activeGenerationId: string | null;
  selectedGenerationAngle: GenerationAngle;
  setActiveStep: (step: StudioStepId) => void;
  setSelectedProductId: (productId: string) => void;
  setUploadedProduct: (product: UploadedProduct) => void;
  clearSelectedProduct: () => void;
  setSelectedModelId: (modelId: string) => void;
  setUploadedModel: (model: UploadedModel) => void;
  clearSelectedModel: () => void;
  setUploadedClothing: (clothing: UploadedClothing) => void;
  confirmUploadedClothing: () => void;
  clearUploadedClothing: () => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setSelectedGenerationAngle: (angle: GenerationAngle) => void;
};

function revokeBlobPreview(previewUrl: string | undefined) {
  if (previewUrl?.startsWith("blob:")) {
    URL.revokeObjectURL(previewUrl);
  }
}

export const useStudioStore = create<StudioStore>((set, get) => ({
  activeStep: DEFAULT_STUDIO_STEP,
  selectedProductId: null,
  uploadedProduct: null,
  selectedModelId: null,
  uploadedModel: null,
  uploadedClothing: null,
  activeGenerationId: null,
  selectedGenerationAngle: DEFAULT_GENERATION_ANGLE,
  setActiveStep: (step) => set({ activeStep: step }),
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
  setSelectedModelId: (modelId) => {
    revokeBlobPreview(get().uploadedModel?.previewUrl);

    set({
      selectedModelId: modelId,
      uploadedModel: null,
    });
  },
  setUploadedModel: (model) => {
    revokeBlobPreview(get().uploadedModel?.previewUrl);

    set({
      uploadedModel: model,
      selectedModelId: null,
    });
  },
  clearSelectedModel: () => {
    revokeBlobPreview(get().uploadedModel?.previewUrl);

    set({
      selectedModelId: null,
      uploadedModel: null,
    });
  },
  setUploadedClothing: (clothing) => {
    const previous = get().uploadedClothing?.previewUrl;
    if (previous && previous !== clothing.previewUrl) {
      revokeBlobPreview(previous);
    }
    set({ uploadedClothing: clothing });
  },
  confirmUploadedClothing: () => {
    const current = get().uploadedClothing;
    if (!current || current.confirmedTop) {
      return;
    }
    set({ uploadedClothing: { ...current, confirmedTop: true } });
  },
  clearUploadedClothing: () => {
    revokeBlobPreview(get().uploadedClothing?.previewUrl);
    set({ uploadedClothing: null });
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
  hasActiveProduct(state);

export const selectHasActiveModel = (state: StudioStore) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: StudioStore) =>
  hasActiveProduct(state) &&
  hasActiveModel(state) &&
  (state.uploadedClothing == null || state.uploadedClothing.confirmedTop);

export const selectCanAdvanceFromStep = (state: StudioStore) => {
  switch (state.activeStep) {
    case "model":
      return hasActiveModel(state);
    case "product":
      return hasActiveProduct(state);
    case "clothing":
      return true;
    default:
      return false;
  }
};

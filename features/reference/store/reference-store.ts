import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import { hasActiveModel } from "@/features/models/get-active-model";
import { hasActiveProduct } from "@/features/products/get-active-product";
import type { UploadedProduct } from "@/features/products/types";
import {
  DEFAULT_REFERENCE_STEP,
  type ReferenceStepId,
} from "@/features/reference/constants";
import type {
  UploadedClothing,
  UploadedReference,
} from "@/features/reference/types";

type ReferenceStore = {
  activeStep: ReferenceStepId;
  reference: UploadedReference | null;
  selectedProductId: string | null;
  uploadedProduct: UploadedProduct | null;
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  uploadedClothing: UploadedClothing | null;
  activeGenerationId: string | null;
  changePrompt: string;
  setActiveStep: (step: ReferenceStepId) => void;
  setReference: (reference: UploadedReference) => void;
  clearReference: () => void;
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
  setChangePrompt: (prompt: string) => void;
};

function revokeBlobPreview(url: string | undefined) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

export const useReferenceStore = create<ReferenceStore>((set, get) => ({
  activeStep: DEFAULT_REFERENCE_STEP,
  reference: null,
  selectedProductId: null,
  uploadedProduct: null,
  selectedModelId: null,
  uploadedModel: null,
  uploadedClothing: null,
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
    set({ activeGenerationId: generationId }),
  setChangePrompt: (prompt) => set({ changePrompt: prompt }),
}));

export const selectHasReference = (state: ReferenceStore) =>
  state.reference !== null;

export const selectHasSelectedProduct = (state: ReferenceStore) =>
  hasActiveProduct(state);

export const selectHasActiveModel = (state: ReferenceStore) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: ReferenceStore) =>
  state.reference !== null &&
  hasActiveProduct(state) &&
  hasActiveModel(state) &&
  (state.uploadedClothing == null || state.uploadedClothing.confirmedTop);

export const selectCanAdvanceFromStep = (state: ReferenceStore) => {
  switch (state.activeStep) {
    case "reference":
      return state.reference !== null;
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

import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import { hasActiveModel } from "@/features/models/get-active-model";
import {
  DEFAULT_IMAGE_REFERENCE_VIEW,
  IMAGE_REFERENCE_SESSION_TITLE,
  type ImageReferenceView,
} from "@/features/image-reference/constants";
import type {
  GarmentKind,
  GarmentViews,
  UploadedGarment,
  UploadedReference,
} from "@/features/image-reference/types";

type ImageReferenceStore = {
  view: ImageReferenceView;
  reference: UploadedReference | null;
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: GarmentViews;
  bottom: GarmentViews;
  activeGenerationId: string | null;
  outputUrl: string | null;
  changePrompt: string;
  projectName: string;
  projectId: string | null;
  setView: (view: ImageReferenceView) => void;
  setReference: (reference: UploadedReference) => void;
  clearReference: () => void;
  setSelectedModelId: (modelId: string) => void;
  setUploadedModel: (model: UploadedModel) => void;
  clearSelectedModel: () => void;
  setGarmentFront: (kind: GarmentKind, garment: UploadedGarment) => void;
  setGarmentBack: (kind: GarmentKind, photo: UploadedModel) => void;
  confirmGarment: (kind: GarmentKind) => void;
  clearGarmentFront: (kind: GarmentKind) => void;
  clearGarmentBack: (kind: GarmentKind) => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setOutputUrl: (outputUrl: string | null) => void;
  setChangePrompt: (prompt: string) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  resetSession: () => void;
};

function revokeBlobPreview(url: string | undefined) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function hasConfirmedGarment(state: ImageReferenceStore) {
  return Boolean(state.top.front?.confirmed || state.bottom.front?.confirmed);
}

function emptyGarmentViews(): GarmentViews {
  return { front: null, back: null };
}

function createEmptySession() {
  return {
    view: DEFAULT_IMAGE_REFERENCE_VIEW,
    reference: null,
    selectedModelId: null,
    uploadedModel: null,
    top: emptyGarmentViews(),
    bottom: emptyGarmentViews(),
    activeGenerationId: null,
    outputUrl: null,
    changePrompt: "",
    projectName: IMAGE_REFERENCE_SESSION_TITLE,
    projectId: null,
  };
}

export const useImageReferenceStore = create<ImageReferenceStore>(
  (set, get) => ({
    ...createEmptySession(),
    setView: (view) => set({ view }),
    setReference: (reference) => {
      revokeBlobPreview(get().reference?.previewUrl);
      set({ reference });
    },
    clearReference: () => {
      revokeBlobPreview(get().reference?.previewUrl);
      set({ reference: null });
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
    setGarmentFront: (kind, garment) => {
      const current = get()[kind];
      const previous = current.front?.previewUrl;
      if (previous && previous !== garment.previewUrl) {
        revokeBlobPreview(previous);
      }
      set({ [kind]: { ...current, front: garment } });
    },
    setGarmentBack: (kind, photo) => {
      const current = get()[kind];
      const previous = current.back?.previewUrl;
      if (previous && previous !== photo.previewUrl) {
        revokeBlobPreview(previous);
      }
      set({ [kind]: { ...current, back: photo } });
    },
    confirmGarment: (kind) => {
      const current = get()[kind];
      if (!current.front || current.front.confirmed) {
        return;
      }
      set({
        [kind]: {
          ...current,
          front: { ...current.front, confirmed: true },
        },
      });
    },
    clearGarmentFront: (kind) => {
      const current = get()[kind];
      revokeBlobPreview(current.front?.previewUrl);
      set({ [kind]: { ...current, front: null } });
    },
    clearGarmentBack: (kind) => {
      const current = get()[kind];
      revokeBlobPreview(current.back?.previewUrl);
      set({ [kind]: { ...current, back: null } });
    },
    setActiveGenerationId: (generationId) =>
      set({ activeGenerationId: generationId }),
    setOutputUrl: (outputUrl) => set({ outputUrl }),
    setChangePrompt: (prompt) => set({ changePrompt: prompt }),
    setProjectName: (projectName) => set({ projectName }),
    setProjectId: (projectId) => set({ projectId }),
    resetSession: () => {
      const current = get();
      revokeBlobPreview(current.reference?.previewUrl);
      revokeBlobPreview(current.uploadedModel?.previewUrl);
      revokeBlobPreview(current.top.front?.previewUrl);
      revokeBlobPreview(current.top.back?.previewUrl);
      revokeBlobPreview(current.bottom.front?.previewUrl);
      revokeBlobPreview(current.bottom.back?.previewUrl);
      set(createEmptySession());
    },
  }),
);

export const selectHasReference = (state: ImageReferenceStore) =>
  state.reference !== null;

export const selectHasActiveModel = (state: ImageReferenceStore) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: ImageReferenceStore) =>
  state.reference !== null && hasConfirmedGarment(state);

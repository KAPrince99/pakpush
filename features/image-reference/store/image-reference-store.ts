import { create } from "zustand";
import { getBrandModelId } from "@/features/brand/brand-defaults-cache";
import type { UploadedModel } from "@/features/models/types";
import {
  DEFAULT_IMAGE_REFERENCE_VIEW,
  IMAGE_REFERENCE_SESSION_TITLE,
  type ImageReferenceView,
} from "@/features/image-reference/constants";
import type {
  GarmentKind,
  GarmentViews,
  ImageReferenceEditorPanel,
  ImageReferenceSettingsSection,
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
  changePrompt: string;
  generationNote: string;
  projectName: string;
  projectId: string | null;
  editorPanel: ImageReferenceEditorPanel;
  settingsSection: ImageReferenceSettingsSection | null;
  settingsScrollId: number;
  modelSheetOpen: boolean;
  garmentSheetKind: GarmentKind | null;
  garmentUploadSheetKind: GarmentKind | null;
  setView: (view: ImageReferenceView) => void;
  setEditorPanel: (panel: ImageReferenceEditorPanel) => void;
  editSettingsSection: (section: ImageReferenceSettingsSection) => void;
  setReference: (reference: UploadedReference) => void;
  clearReference: () => void;
  setSelectedModelId: (modelId: string) => void;
  setUploadedModel: (model: UploadedModel) => void;
  clearSelectedModel: () => void;
  setGarmentFront: (kind: GarmentKind, garment: UploadedGarment) => void;
  setGarmentBack: (kind: GarmentKind, photo: UploadedModel) => void;
  clearGarmentFront: (kind: GarmentKind) => void;
  clearGarmentBack: (kind: GarmentKind) => void;
  openModelSheet: () => void;
  closeModelSheet: () => void;
  openGarmentSheet: (kind: GarmentKind) => void;
  closeGarmentSheet: () => void;
  openGarmentUploadSheet: (kind: GarmentKind) => void;
  closeGarmentUploadSheet: () => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setChangePrompt: (prompt: string) => void;
  setGenerationNote: (generationNote: string) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  restoreSavedSession: (session: {
    reference: UploadedReference | null;
    selectedModelId: string | null;
    uploadedModel: UploadedModel | null;
    top: GarmentViews;
    bottom: GarmentViews;
    projectId: string | null;
    projectName: string;
    generationId: string;
  }) => void;
  resetSession: () => void;
};

function revokeBlobPreview(url: string | undefined) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function emptyGarmentViews(): GarmentViews {
  return { front: null, back: null };
}

function createEmptySession() {
  return {
    view: DEFAULT_IMAGE_REFERENCE_VIEW,
    reference: null,
    selectedModelId: getBrandModelId(),
    uploadedModel: null,
    top: emptyGarmentViews(),
    bottom: emptyGarmentViews(),
    activeGenerationId: null,
    changePrompt: "",
    generationNote: "",
    projectName: IMAGE_REFERENCE_SESSION_TITLE,
    projectId: null,
    editorPanel: "result" as const,
    settingsSection: null,
    settingsScrollId: 0,
    modelSheetOpen: false,
    garmentSheetKind: null as GarmentKind | null,
    garmentUploadSheetKind: null as GarmentKind | null,
  };
}

export const useImageReferenceStore = create<ImageReferenceStore>(
  (set, get) => ({
    ...createEmptySession(),
    setView: (view) => set({ view }),
    setEditorPanel: (panel) =>
      set(
        panel === "settings"
          ? { editorPanel: panel, settingsSection: null }
          : { editorPanel: panel },
      ),
    editSettingsSection: (section) =>
      set({
        editorPanel: "settings",
        settingsSection: section,
        settingsScrollId: get().settingsScrollId + 1,
        view: "results",
      }),
    setReference: (reference) => {
      revokeBlobPreview(get().reference?.previewUrl);
      set({ reference });
    },
    clearReference: () => {
      revokeBlobPreview(get().reference?.previewUrl);
      set({ reference: null });
    },
    setSelectedModelId: (modelId) => {
      const current = get();

      if (current.selectedModelId === modelId && !current.uploadedModel) {
        set({ selectedModelId: null, uploadedModel: null });
        return;
      }

      revokeBlobPreview(current.uploadedModel?.previewUrl);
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
      set({
        [kind]: {
          ...current,
          front: { ...garment, confirmed: true },
        },
      });
    },
    setGarmentBack: (kind, photo) => {
      const current = get()[kind];
      const previous = current.back?.previewUrl;
      if (previous && previous !== photo.previewUrl) {
        revokeBlobPreview(previous);
      }
      set({ [kind]: { ...current, back: photo } });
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
    openModelSheet: () => set({ modelSheetOpen: true }),
    closeModelSheet: () => set({ modelSheetOpen: false }),
    openGarmentSheet: (kind) =>
      set({ garmentSheetKind: kind, garmentUploadSheetKind: null }),
    closeGarmentSheet: () => set({ garmentSheetKind: null }),
    openGarmentUploadSheet: (kind) =>
      set({ garmentUploadSheetKind: kind, garmentSheetKind: null }),
    closeGarmentUploadSheet: () => set({ garmentUploadSheetKind: null }),
    setActiveGenerationId: (generationId) =>
      set({ activeGenerationId: generationId }),
    setChangePrompt: (prompt) => set({ changePrompt: prompt }),
    setGenerationNote: (generationNote) => set({ generationNote }),
    setProjectName: (projectName) => set({ projectName }),
    setProjectId: (projectId) => set({ projectId }),
    restoreSavedSession: (session) => {
      const current = get();
      revokeBlobPreview(current.reference?.previewUrl);
      revokeBlobPreview(current.uploadedModel?.previewUrl);
      revokeBlobPreview(current.top.front?.previewUrl);
      revokeBlobPreview(current.top.back?.previewUrl);
      revokeBlobPreview(current.bottom.front?.previewUrl);
      revokeBlobPreview(current.bottom.back?.previewUrl);
      set({
        ...createEmptySession(),
        view: "results",
        reference: session.reference,
        selectedModelId: session.selectedModelId,
        uploadedModel: session.uploadedModel,
        top: session.top,
        bottom: session.bottom,
        activeGenerationId: session.generationId,
        projectId: session.projectId,
        projectName: session.projectName,
        editorPanel: "result",
      });
    },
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

export {
  selectCanGenerate,
  selectHasActiveModel,
  selectHasReference,
} from "@/features/image-reference/store/image-reference-selectors";

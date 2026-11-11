import { create } from "zustand";
import {
  getBrandBackgroundPreset,
  getBrandModelId,
  getBrandOnModelBackgroundSceneId,
} from "@/features/brand/brand-defaults-cache";
import type { UploadedModel } from "@/features/models/types";
import type { OnModelBackgroundSceneId } from "@/features/on-model/background-scenes";
import { ON_MODEL_SESSION_TITLE } from "@/features/on-model/constants";
import type {
  OnModelEditorPanel,
  OnModelGarmentKind,
  OnModelGarmentPhoto,
  OnModelGarmentViews,
  OnModelOutputChoice,
  OnModelResultView,
  OnModelSettingsSection,
} from "@/features/on-model/types";
import {
  DEFAULT_ON_MODEL_BACKGROUND_PRESET,
  type StudioBackgroundPreset,
} from "@/features/studio-shell/generation-options";

type OnModelStore = {
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: OnModelGarmentViews;
  bottom: OnModelGarmentViews;
  resultView: OnModelResultView;
  activeGenerationId: string | null;
  projectName: string;
  projectId: string | null;
  editorPanel: OnModelEditorPanel;
  settingsSection: OnModelSettingsSection | null;
  settingsScrollId: number;
  outputChoice: OnModelOutputChoice;
  changePrompt: string;
  generationNote: string;
  backgroundPreset: StudioBackgroundPreset;
  backgroundSceneId: OnModelBackgroundSceneId | null;
  backgroundChosen: boolean;
  backgroundSheetOpen: boolean;
  modelSheetOpen: boolean;
  garmentSheetKind: OnModelGarmentKind | null;
  garmentUploadSheetKind: OnModelGarmentKind | null;
  setSelectedModelId: (modelId: string) => void;
  setUploadedModel: (model: UploadedModel) => void;
  clearSelectedModel: () => void;
  setGarmentFront: (
    kind: OnModelGarmentKind,
    garment: OnModelGarmentPhoto,
  ) => void;
  setGarmentBack: (kind: OnModelGarmentKind, photo: UploadedModel) => void;
  clearGarmentFront: (kind: OnModelGarmentKind) => void;
  clearGarmentBack: (kind: OnModelGarmentKind) => void;
  setResultView: (resultView: OnModelResultView) => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  restoreSavedSession: (session: {
    selectedModelId: string | null;
    uploadedModel: UploadedModel | null;
    top: OnModelGarmentViews;
    bottom: OnModelGarmentViews;
    outputChoice: OnModelOutputChoice;
    projectId: string | null;
    projectName: string;
    generationId: string;
  }) => void;
  setEditorPanel: (panel: OnModelEditorPanel) => void;
  editSettingsSection: (section: OnModelSettingsSection) => void;
  setOutputChoice: (outputChoice: OnModelOutputChoice) => void;
  setChangePrompt: (changePrompt: string) => void;
  setGenerationNote: (generationNote: string) => void;
  setBackgroundPreset: (backgroundPreset: StudioBackgroundPreset) => void;
  setBackgroundSceneId: (backgroundSceneId: OnModelBackgroundSceneId) => void;
  clearBackgroundPreset: () => void;
  openBackgroundSheet: () => void;
  closeBackgroundSheet: () => void;
  openModelSheet: () => void;
  closeModelSheet: () => void;
  openGarmentSheet: (kind: OnModelGarmentKind) => void;
  closeGarmentSheet: () => void;
  openGarmentUploadSheet: (kind: OnModelGarmentKind) => void;
  closeGarmentUploadSheet: () => void;
  resetSession: () => void;
};

function revokeBlobPreview(url: string | undefined) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function emptyGarmentViews(): OnModelGarmentViews {
  return { front: null, back: null };
}

function createEmptySession() {
  const brandSceneId = getBrandOnModelBackgroundSceneId();
  const brandBackground = brandSceneId ? null : getBrandBackgroundPreset();
  const brandModelId = getBrandModelId();

  return {
    selectedModelId: brandModelId,
    uploadedModel: null,
    top: emptyGarmentViews(),
    bottom: emptyGarmentViews(),
    resultView: "front" as const,
    activeGenerationId: null,
    projectName: ON_MODEL_SESSION_TITLE,
    projectId: null,
    editorPanel: "result" as const,
    settingsSection: null,
    settingsScrollId: 0,
    outputChoice: "front" as const,
    changePrompt: "",
    generationNote: "",
    backgroundPreset: brandBackground ?? DEFAULT_ON_MODEL_BACKGROUND_PRESET,
    backgroundSceneId: brandSceneId,
    backgroundChosen: Boolean(brandSceneId || brandBackground),
    backgroundSheetOpen: false,
    modelSheetOpen: false,
    garmentSheetKind: null as OnModelGarmentKind | null,
    garmentUploadSheetKind: null as OnModelGarmentKind | null,
  };
}

export const useOnModelStore = create<OnModelStore>((set, get) => ({
  ...createEmptySession(),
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
  setResultView: (resultView) => set({ resultView }),
  setActiveGenerationId: (activeGenerationId) => set({ activeGenerationId }),
  setProjectName: (projectName) => set({ projectName }),
  setProjectId: (projectId) => set({ projectId }),
  restoreSavedSession: (session) => {
    const current = get();
    revokeBlobPreview(current.uploadedModel?.previewUrl);
    revokeBlobPreview(current.top.front?.previewUrl);
    revokeBlobPreview(current.top.back?.previewUrl);
    revokeBlobPreview(current.bottom.front?.previewUrl);
    revokeBlobPreview(current.bottom.back?.previewUrl);
    set({
      ...createEmptySession(),
      selectedModelId: session.selectedModelId,
      uploadedModel: session.uploadedModel,
      top: session.top,
      bottom: session.bottom,
      outputChoice: session.outputChoice,
      resultView: "front",
      activeGenerationId: session.generationId,
      projectId: session.projectId,
      projectName: session.projectName,
      editorPanel: "result",
      backgroundChosen: true,
    });
  },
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
    }),
  setOutputChoice: (outputChoice) => set({ outputChoice }),
  setChangePrompt: (changePrompt) => set({ changePrompt }),
  setGenerationNote: (generationNote) => set({ generationNote }),
  setBackgroundPreset: (backgroundPreset) =>
    set({
      backgroundPreset,
      backgroundSceneId: null,
      backgroundChosen: true,
    }),
  setBackgroundSceneId: (backgroundSceneId) =>
    set({
      backgroundSceneId,
      backgroundChosen: true,
    }),
  clearBackgroundPreset: () =>
    set({
      backgroundPreset: DEFAULT_ON_MODEL_BACKGROUND_PRESET,
      backgroundSceneId: null,
      backgroundChosen: false,
    }),
  openBackgroundSheet: () => set({ backgroundSheetOpen: true }),
  closeBackgroundSheet: () => set({ backgroundSheetOpen: false }),
  openModelSheet: () => set({ modelSheetOpen: true }),
  closeModelSheet: () => set({ modelSheetOpen: false }),
  openGarmentSheet: (kind) =>
    set({ garmentSheetKind: kind, garmentUploadSheetKind: null }),
  closeGarmentSheet: () => set({ garmentSheetKind: null }),
  openGarmentUploadSheet: (kind) =>
    set({ garmentUploadSheetKind: kind, garmentSheetKind: null }),
  closeGarmentUploadSheet: () => set({ garmentUploadSheetKind: null }),
  resetSession: () => {
    const current = get();
    revokeBlobPreview(current.uploadedModel?.previewUrl);
    revokeBlobPreview(current.top.front?.previewUrl);
    revokeBlobPreview(current.top.back?.previewUrl);
    revokeBlobPreview(current.bottom.front?.previewUrl);
    revokeBlobPreview(current.bottom.back?.previewUrl);
    set(createEmptySession());
  },
}));

export {
  selectCanGenerate,
  selectHasActiveModel,
} from "@/features/on-model/store/on-model-selectors";

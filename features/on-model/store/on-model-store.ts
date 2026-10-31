import { create } from "zustand";
import { hasActiveModel } from "@/features/models/get-active-model";
import type { UploadedModel } from "@/features/models/types";
import {
  ON_MODEL_PROGRESS_MESSAGES,
  ON_MODEL_SESSION_TITLE,
  type OnModelGenerationStage,
} from "@/features/on-model/constants";
import type {
  OnModelEditorPanel,
  OnModelGarmentKind,
  OnModelGarmentPhoto,
  OnModelGarmentViews,
  OnModelGenerationStatus,
  OnModelSettingsSection,
} from "@/features/on-model/types";

type OnModelStore = {
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: OnModelGarmentViews;
  bottom: OnModelGarmentViews;
  outputUrl: string | null;
  generationStatus: OnModelGenerationStatus;
  generationStage: OnModelGenerationStage;
  generationStartedAt: number | null;
  generationError: string | null;
  activeGenerationId: string | null;
  hasGeneratedResult: boolean;
  projectName: string;
  projectId: string | null;
  editorPanel: OnModelEditorPanel;
  settingsSection: OnModelSettingsSection | null;
  settingsScrollId: number;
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
  setOutputUrl: (outputUrl: string | null) => void;
  setGenerationStatus: (generationStatus: OnModelGenerationStatus) => void;
  setActiveGenerationId: (generationId: string | null) => void;
  markGenerationStarted: () => void;
  failGeneration: (message: string) => void;
  applyRemoteGeneration: (generation: {
    status: "pending" | "processing" | "completed" | "failed";
    stage: OnModelGenerationStage;
    output_url: string | null;
    error?: string | null;
  }) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  setEditorPanel: (panel: OnModelEditorPanel) => void;
  editSettingsSection: (section: OnModelSettingsSection) => void;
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
  return {
    selectedModelId: null,
    uploadedModel: null,
    top: emptyGarmentViews(),
    bottom: emptyGarmentViews(),
    outputUrl: null,
    generationStatus: "idle" as const,
    generationStage: "preparing" as const,
    generationStartedAt: null,
    generationError: null,
    activeGenerationId: null,
    hasGeneratedResult: false,
    projectName: ON_MODEL_SESSION_TITLE,
    projectId: null,
    editorPanel: "result" as const,
    settingsSection: null,
    settingsScrollId: 0,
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
  setOutputUrl: (outputUrl) => set({ outputUrl }),
  setGenerationStatus: (generationStatus) => set({ generationStatus }),
  setActiveGenerationId: (activeGenerationId) => set({ activeGenerationId }),
  markGenerationStarted: () =>
    set({
      generationStatus: "processing",
      generationStage: "preparing",
      generationStartedAt: Date.now(),
      outputUrl: null,
      generationError: null,
    }),
  failGeneration: (message) =>
    set({
      generationStatus: "failed",
      generationError: message || ON_MODEL_PROGRESS_MESSAGES.failed,
    }),
  applyRemoteGeneration: (generation) => {
    if (generation.status === "completed" && generation.output_url) {
      set({
        outputUrl: generation.output_url,
        generationStatus: "completed",
        generationStage: generation.stage,
        hasGeneratedResult: true,
        editorPanel: "settings",
        generationError: null,
      });
      return;
    }

    if (
      generation.status === "failed" ||
      (generation.status === "completed" && !generation.output_url)
    ) {
      set({
        generationStatus: "failed",
        generationStage: generation.stage,
        generationError:
          generation.error || ON_MODEL_PROGRESS_MESSAGES.failed,
      });
      return;
    }

    set({
      generationStatus: "processing",
      generationStage: generation.stage,
      outputUrl: null,
      generationError: null,
    });
  },
  setProjectName: (projectName) => set({ projectName }),
  setProjectId: (projectId) => set({ projectId }),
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

export const selectHasActiveModel = (state: OnModelStore) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: OnModelStore) =>
  hasActiveModel(state) &&
  Boolean(state.top.front?.confirmed && state.bottom.front?.confirmed);

export const selectResultUrl = (state: OnModelStore) =>
  state.generationStatus === "completed" && state.outputUrl
    ? state.outputUrl
    : null;

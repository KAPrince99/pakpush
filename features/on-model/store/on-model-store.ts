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
  OnModelOutputChoice,
  OnModelResultView,
  OnModelSettingsSection,
} from "@/features/on-model/types";

type OnModelStore = {
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: OnModelGarmentViews;
  bottom: OnModelGarmentViews;
  outputUrl: string | null;
  outputBackUrl: string | null;
  resultView: OnModelResultView;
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
  outputChoice: OnModelOutputChoice;
  changePrompt: string;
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
  setResultView: (resultView: OnModelResultView) => void;
  setGenerationStatus: (generationStatus: OnModelGenerationStatus) => void;
  setActiveGenerationId: (generationId: string | null) => void;
  markGenerationStarted: () => void;
  failGeneration: (message: string) => void;
  applyRemoteGeneration: (generation: {
    status: "pending" | "processing" | "completed" | "failed";
    stage: OnModelGenerationStage;
    output_url: string | null;
    output_back_url?: string | null;
    error?: string | null;
  }) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  restoreSavedSession: (session: {
    selectedModelId: string | null;
    uploadedModel: UploadedModel | null;
    top: OnModelGarmentViews;
    bottom: OnModelGarmentViews;
    outputUrl: string | null;
    outputBackUrl: string | null;
    outputChoice: OnModelOutputChoice;
    projectId: string | null;
    projectName: string;
    generationId: string;
  }) => void;
  setEditorPanel: (panel: OnModelEditorPanel) => void;
  editSettingsSection: (section: OnModelSettingsSection) => void;
  setOutputChoice: (outputChoice: OnModelOutputChoice) => void;
  setChangePrompt: (changePrompt: string) => void;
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
    outputBackUrl: null,
    resultView: "front" as const,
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
    outputChoice: "front" as const,
    changePrompt: "",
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
  setResultView: (resultView) => {
    if (resultView === "back" && !get().outputBackUrl) {
      return;
    }

    set({ resultView });
  },
  setGenerationStatus: (generationStatus) => set({ generationStatus }),
  setActiveGenerationId: (activeGenerationId) => set({ activeGenerationId }),
  markGenerationStarted: () =>
    set({
      generationStatus: "processing",
      generationStage: "preparing",
      generationStartedAt: Date.now(),
      outputUrl: null,
      outputBackUrl: null,
      resultView: "front",
      generationError: null,
    }),
  failGeneration: (message) =>
    set({
      generationStatus: "failed",
      generationError: message || ON_MODEL_PROGRESS_MESSAGES.failed,
    }),
  applyRemoteGeneration: (generation) => {
    if (generation.status === "completed" && generation.output_url) {
      const outputBackUrl = generation.output_back_url ?? null;

      set({
        outputUrl: generation.output_url,
        outputBackUrl,
        resultView: outputBackUrl ? get().resultView : "front",
        generationStatus: "completed",
        generationStage: generation.stage,
        hasGeneratedResult: true,
        editorPanel: "result",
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
      outputUrl: generation.output_url,
      outputBackUrl: generation.output_back_url ?? null,
      resultView: generation.output_back_url ? get().resultView : "front",
      generationError: null,
    });
  },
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
      outputUrl: session.outputUrl,
      outputBackUrl: session.outputBackUrl,
      outputChoice: session.outputChoice,
      resultView: "front",
      generationStatus: session.outputUrl ? "completed" : "idle",
      activeGenerationId: session.generationId,
      hasGeneratedResult: Boolean(session.outputUrl),
      projectId: session.projectId,
      projectName: session.projectName,
      editorPanel: "result",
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

export const selectResultUrl = (state: OnModelStore) => {
  const frontIsVisible =
    state.generationStatus === "completed" ||
    (state.generationStatus === "processing" && Boolean(state.outputUrl));

  if (!frontIsVisible) {
    return null;
  }

  if (state.resultView === "back" && state.outputBackUrl) {
    return state.outputBackUrl;
  }

  return state.outputUrl;
};

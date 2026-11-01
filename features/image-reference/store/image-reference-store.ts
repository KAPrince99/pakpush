import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import { hasActiveModel } from "@/features/models/get-active-model";
import {
  DEFAULT_IMAGE_REFERENCE_VIEW,
  DUMMY_IMAGE_REFERENCE_GENERATION_OUTPUT_URL,
  IMAGE_REFERENCE_MOCK_GENERATION_MS,
  IMAGE_REFERENCE_MOCK_STAGE_MS,
  IMAGE_REFERENCE_SESSION_TITLE,
  type ImageReferenceGenerationStage,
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
  outputUrl: string | null;
  changePrompt: string;
  projectName: string;
  projectId: string | null;
  mockGenerationStatus: "idle" | "processing" | "completed";
  mockGenerationStage: ImageReferenceGenerationStage;
  mockGenerationStartedAt: number | null;
  hasGeneratedResult: boolean;
  mockOutputUrl: string | null;
  editorPanel: ImageReferenceEditorPanel;
  settingsSection: ImageReferenceSettingsSection | null;
  settingsScrollId: number;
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
  confirmGarment: (kind: GarmentKind) => void;
  clearGarmentFront: (kind: GarmentKind) => void;
  clearGarmentBack: (kind: GarmentKind) => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setOutputUrl: (outputUrl: string | null) => void;
  setChangePrompt: (prompt: string) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  restoreSavedSession: (session: {
    reference: UploadedReference | null;
    selectedModelId: string | null;
    uploadedModel: UploadedModel | null;
    top: GarmentViews;
    bottom: GarmentViews;
    outputUrl: string | null;
    projectId: string | null;
    projectName: string;
    generationId: string;
  }) => void;
  setMockOutputUrl: (outputUrl: string | null) => void;
  startMockGeneration: () => void;
  setMockGenerationStage: (stage: ImageReferenceGenerationStage) => void;
  completeMockGeneration: () => void;
  cancelMockGeneration: () => void;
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

let mockGenerationTimerIds: ReturnType<typeof setTimeout>[] = [];

function clearMockGenerationTimers() {
  for (const timerId of mockGenerationTimerIds) {
    clearTimeout(timerId);
  }

  mockGenerationTimerIds = [];
}

function mockResultUrl(mockOutputUrl: string | null) {
  return mockOutputUrl ?? DUMMY_IMAGE_REFERENCE_GENERATION_OUTPUT_URL;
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
    mockGenerationStatus: "idle" as const,
    mockGenerationStage: "preparing" as const,
    mockGenerationStartedAt: null,
    hasGeneratedResult: false,
    editorPanel: "result" as const,
    settingsSection: null,
    settingsScrollId: 0,
  };
}

export const useImageReferenceStore = create<ImageReferenceStore>(
  (set, get) => ({
    ...createEmptySession(),
    mockOutputUrl: null,
    setView: (view) => {
      if (get().mockGenerationStatus === "processing") {
        return;
      }

      set({ view });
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
        ...(get().mockGenerationStatus === "processing"
          ? {}
          : { view: "results" as const }),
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
    restoreSavedSession: (session) => {
      clearMockGenerationTimers();
      const current = get();
      revokeBlobPreview(current.reference?.previewUrl);
      revokeBlobPreview(current.uploadedModel?.previewUrl);
      revokeBlobPreview(current.top.front?.previewUrl);
      revokeBlobPreview(current.top.back?.previewUrl);
      revokeBlobPreview(current.bottom.front?.previewUrl);
      revokeBlobPreview(current.bottom.back?.previewUrl);
      set({
        ...createEmptySession(),
        mockOutputUrl: current.mockOutputUrl,
        view: session.outputUrl ? "results" : "studio",
        reference: session.reference,
        selectedModelId: session.selectedModelId,
        uploadedModel: session.uploadedModel,
        top: session.top,
        bottom: session.bottom,
        activeGenerationId: session.generationId,
        outputUrl: session.outputUrl,
        projectId: session.projectId,
        projectName: session.projectName,
        mockGenerationStatus: session.outputUrl ? "completed" : "idle",
        mockGenerationStage: session.outputUrl ? "saving" : "preparing",
        hasGeneratedResult: Boolean(session.outputUrl),
        editorPanel: "result",
      });
    },
    setMockOutputUrl: (mockOutputUrl) => set({ mockOutputUrl }),
    startMockGeneration: () => {
      clearMockGenerationTimers();
      set({
        view: "results",
        editorPanel: "result",
        settingsSection: null,
        mockGenerationStatus: "processing",
        mockGenerationStage: "preparing",
        mockGenerationStartedAt: Date.now(),
        outputUrl: null,
      });

      mockGenerationTimerIds = [
        setTimeout(() => {
          get().setMockGenerationStage("generating");
        }, IMAGE_REFERENCE_MOCK_STAGE_MS.preparing),
        setTimeout(() => {
          get().setMockGenerationStage("saving");
        }, IMAGE_REFERENCE_MOCK_STAGE_MS.preparing + IMAGE_REFERENCE_MOCK_STAGE_MS.generating),
        setTimeout(() => {
          get().completeMockGeneration();
        }, IMAGE_REFERENCE_MOCK_GENERATION_MS),
      ];
    },
    setMockGenerationStage: (stage) => set({ mockGenerationStage: stage }),
    completeMockGeneration: () => {
      clearMockGenerationTimers();
      set({
        mockGenerationStatus: "completed",
        mockGenerationStage: "saving",
        outputUrl: mockResultUrl(get().mockOutputUrl),
        hasGeneratedResult: true,
      });
    },
    cancelMockGeneration: () => {
      if (get().mockGenerationStatus !== "processing") {
        return;
      }

      clearMockGenerationTimers();
      const hadResult = get().hasGeneratedResult;
      set({
        mockGenerationStatus: hadResult ? "completed" : "idle",
        mockGenerationStage: hadResult ? "saving" : "preparing",
        mockGenerationStartedAt: null,
        outputUrl: hadResult ? mockResultUrl(get().mockOutputUrl) : null,
      });
    },
    resetSession: () => {
      clearMockGenerationTimers();
      const current = get();
      revokeBlobPreview(current.reference?.previewUrl);
      revokeBlobPreview(current.uploadedModel?.previewUrl);
      revokeBlobPreview(current.top.front?.previewUrl);
      revokeBlobPreview(current.top.back?.previewUrl);
      revokeBlobPreview(current.bottom.front?.previewUrl);
      revokeBlobPreview(current.bottom.back?.previewUrl);
      set({
        ...createEmptySession(),
        mockOutputUrl: current.mockOutputUrl,
      });
    },
  }),
);

export const selectHasReference = (state: ImageReferenceStore) =>
  state.reference !== null;

export const selectHasActiveModel = (state: ImageReferenceStore) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: ImageReferenceStore) =>
  state.reference !== null && hasConfirmedGarment(state);

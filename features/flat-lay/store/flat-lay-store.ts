import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import {
  FLAT_LAY_PROGRESS_MESSAGES,
  FLAT_LAY_SESSION_TITLE,
  type FlatLayGenerationStage,
} from "@/features/flat-lay/constants";
import type {
  FlatLayEditorPanel,
  FlatLayGarmentKind,
  FlatLayGarmentPhoto,
  FlatLayGarmentViews,
  FlatLayGenerationStatus,
  FlatLaySettingsSection,
} from "@/features/flat-lay/types";

type FlatLayStore = {
  top: FlatLayGarmentViews;
  bottom: FlatLayGarmentViews;
  outputUrl: string | null;
  generationStatus: FlatLayGenerationStatus;
  generationStage: FlatLayGenerationStage;
  generationStartedAt: number | null;
  generationError: string | null;
  productCategory: string | null;
  productType: string | null;
  activeGenerationId: string | null;
  hasGeneratedResult: boolean;
  projectName: string;
  projectId: string | null;
  editorPanel: FlatLayEditorPanel;
  settingsSection: FlatLaySettingsSection | null;
  settingsScrollId: number;
  changePrompt: string;
  setGarmentFront: (
    kind: FlatLayGarmentKind,
    garment: FlatLayGarmentPhoto,
  ) => void;
  setGarmentBack: (kind: FlatLayGarmentKind, photo: UploadedModel) => void;
  clearGarmentFront: (kind: FlatLayGarmentKind) => void;
  clearGarmentBack: (kind: FlatLayGarmentKind) => void;
  setOutputUrl: (outputUrl: string | null) => void;
  setGenerationStatus: (generationStatus: FlatLayGenerationStatus) => void;
  setActiveGenerationId: (generationId: string | null) => void;
  markGenerationStarted: () => void;
  failGeneration: (message: string) => void;
  applyRemoteGeneration: (generation: {
    status: "pending" | "processing" | "completed" | "failed";
    stage: FlatLayGenerationStage;
    output_url: string | null;
    error?: string | null;
    product_category?: string | null;
    product_type?: string | null;
  }) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  restoreSavedSession: (session: {
    top: FlatLayGarmentViews;
    bottom: FlatLayGarmentViews;
    outputUrl: string | null;
    projectId: string | null;
    projectName: string;
    generationId: string;
  }) => void;
  setEditorPanel: (panel: FlatLayEditorPanel) => void;
  editSettingsSection: (section: FlatLaySettingsSection) => void;
  setChangePrompt: (changePrompt: string) => void;
  resetSession: () => void;
};

function revokeBlobPreview(url: string | undefined) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function emptyGarmentViews(): FlatLayGarmentViews {
  return { front: null, back: null };
}

function createEmptySession() {
  return {
    top: emptyGarmentViews(),
    bottom: emptyGarmentViews(),
    outputUrl: null,
    generationStatus: "idle" as const,
    generationStage: "preparing" as const,
    generationStartedAt: null,
    generationError: null,
    productCategory: null,
    productType: null,
    activeGenerationId: null,
    hasGeneratedResult: false,
    projectName: FLAT_LAY_SESSION_TITLE,
    projectId: null,
    editorPanel: "result" as const,
    settingsSection: null,
    settingsScrollId: 0,
    changePrompt: "",
  };
}

export const useFlatLayStore = create<FlatLayStore>((set, get) => ({
  ...createEmptySession(),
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
      productCategory: null,
      productType: null,
    }),
  failGeneration: (message) =>
    set({
      generationStatus: "failed",
      generationError: message || FLAT_LAY_PROGRESS_MESSAGES.failed,
    }),
  applyRemoteGeneration: (generation) => {
    const current = get();
    const detection = {
      productCategory:
        generation.product_category !== undefined
          ? generation.product_category
          : current.productCategory,
      productType:
        generation.product_type !== undefined
          ? generation.product_type
          : current.productType,
    };

    if (generation.status === "completed" && generation.output_url) {
      set({
        outputUrl: generation.output_url,
        generationStatus: "completed",
        generationStage: generation.stage,
        hasGeneratedResult: true,
        editorPanel: "result",
        generationError: null,
        ...detection,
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
          generation.error || FLAT_LAY_PROGRESS_MESSAGES.failed,
        ...detection,
      });
      return;
    }

    set({
      generationStatus: "processing",
      generationStage: generation.stage,
      outputUrl: generation.output_url,
      generationError: null,
      ...detection,
    });
  },
  setProjectName: (projectName) => set({ projectName }),
  setProjectId: (projectId) => set({ projectId }),
  restoreSavedSession: (session) => {
    const current = get();
    revokeBlobPreview(current.top.front?.previewUrl);
    revokeBlobPreview(current.top.back?.previewUrl);
    revokeBlobPreview(current.bottom.front?.previewUrl);
    revokeBlobPreview(current.bottom.back?.previewUrl);
    set({
      ...createEmptySession(),
      top: session.top,
      bottom: session.bottom,
      outputUrl: session.outputUrl,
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
  setChangePrompt: (changePrompt) => set({ changePrompt }),
  resetSession: () => {
    const current = get();
    revokeBlobPreview(current.top.front?.previewUrl);
    revokeBlobPreview(current.top.back?.previewUrl);
    revokeBlobPreview(current.bottom.front?.previewUrl);
    revokeBlobPreview(current.bottom.back?.previewUrl);
    set(createEmptySession());
  },
}));

export const selectCanGenerate = (state: FlatLayStore) =>
  Boolean(state.top.front?.confirmed);

export const selectResultUrl = (state: FlatLayStore) => {
  const isVisible =
    state.generationStatus === "completed" ||
    (state.generationStatus === "processing" && Boolean(state.outputUrl));

  if (!isVisible) {
    return null;
  }

  return state.outputUrl;
};

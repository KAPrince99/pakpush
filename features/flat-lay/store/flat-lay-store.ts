import { create } from "zustand";
import { getBrandBackgroundPreset } from "@/features/brand/brand-defaults-cache";
import { FLAT_LAY_SESSION_TITLE } from "@/features/flat-lay/constants";
import type {
  FlatLayClientOutputMode,
  FlatLayEditorPanel,
  FlatLayMultiProductDetection,
  FlatLayProductPhoto,
  FlatLaySettingsSection,
} from "@/features/flat-lay/types";
import {
  DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
  type StudioBackgroundPreset,
} from "@/features/studio-shell/generation-options";

type FlatLayStore = {
  productPhotos: FlatLayProductPhoto[];
  outputMode: FlatLayClientOutputMode;
  multiDetection: FlatLayMultiProductDetection | null;
  activeGenerationId: string | null;
  activeBatchId: string | null;
  projectName: string;
  projectId: string | null;
  editorPanel: FlatLayEditorPanel;
  settingsSection: FlatLaySettingsSection | null;
  settingsScrollId: number;
  changePrompt: string;
  generationNote: string;
  backgroundPreset: StudioBackgroundPreset;
  backgroundChosen: boolean;
  backgroundSheetOpen: boolean;
  addProductPhotos: (photos: FlatLayProductPhoto[]) => void;
  removeProductPhoto: (photoId: string) => void;
  clearProductPhotos: () => void;
  setOutputMode: (outputMode: FlatLayClientOutputMode) => void;
  setMultiDetection: (detection: FlatLayMultiProductDetection | null) => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setActiveBatchId: (batchId: string | null) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  restoreSavedSession: (session: {
    productPhotos: FlatLayProductPhoto[];
    outputMode: FlatLayClientOutputMode;
    projectId: string | null;
    projectName: string;
    generationId: string;
    batchId: string | null;
  }) => void;
  setEditorPanel: (panel: FlatLayEditorPanel) => void;
  editSettingsSection: (section: FlatLaySettingsSection) => void;
  setChangePrompt: (changePrompt: string) => void;
  setGenerationNote: (generationNote: string) => void;
  setBackgroundPreset: (backgroundPreset: StudioBackgroundPreset) => void;
  clearBackgroundPreset: () => void;
  openBackgroundSheet: () => void;
  closeBackgroundSheet: () => void;
  resetSession: () => void;
};

function revokeBlobPreview(url: string | undefined) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function revokePhotos(photos: FlatLayProductPhoto[]) {
  for (const photo of photos) {
    revokeBlobPreview(photo.previewUrl);
  }
}

function syncOutputModeForCount(
  count: number,
  current: FlatLayClientOutputMode,
): FlatLayClientOutputMode {
  if (count <= 0) {
    return null;
  }

  if (count === 1) {
    return "single";
  }

  if (current === "separate" || current === "combined") {
    return current;
  }

  return null;
}

function createEmptySession() {
  const brandBackground = getBrandBackgroundPreset();

  return {
    productPhotos: [] as FlatLayProductPhoto[],
    outputMode: null as FlatLayClientOutputMode,
    multiDetection: null as FlatLayMultiProductDetection | null,
    activeGenerationId: null as string | null,
    activeBatchId: null as string | null,
    projectName: FLAT_LAY_SESSION_TITLE,
    projectId: null as string | null,
    editorPanel: "result" as const,
    settingsSection: null as FlatLaySettingsSection | null,
    settingsScrollId: 0,
    changePrompt: "",
    generationNote: "",
    backgroundPreset: brandBackground ?? DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
    backgroundChosen: Boolean(brandBackground),
    backgroundSheetOpen: false,
  };
}

export const useFlatLayStore = create<FlatLayStore>((set, get) => ({
  ...createEmptySession(),
  addProductPhotos: (photos) => {
    if (photos.length === 0) {
      return;
    }

    const current = get().productPhotos;
    const next = [...current, ...photos];
    set({
      productPhotos: next,
      outputMode: syncOutputModeForCount(next.length, get().outputMode),
      multiDetection: null,
    });
  },
  removeProductPhoto: (photoId) => {
    const current = get().productPhotos;
    const removed = current.find((photo) => photo.id === photoId);
    revokeBlobPreview(removed?.previewUrl);
    const next = current.filter((photo) => photo.id !== photoId);
    set({
      productPhotos: next,
      outputMode: syncOutputModeForCount(next.length, get().outputMode),
      multiDetection: null,
    });
  },
  clearProductPhotos: () => {
    revokePhotos(get().productPhotos);
    set({
      productPhotos: [],
      outputMode: null,
      multiDetection: null,
    });
  },
  setOutputMode: (outputMode) => set({ outputMode }),
  setMultiDetection: (multiDetection) => set({ multiDetection }),
  setActiveGenerationId: (activeGenerationId) => set({ activeGenerationId }),
  setActiveBatchId: (activeBatchId) => set({ activeBatchId }),
  setProjectName: (projectName) => set({ projectName }),
  setProjectId: (projectId) => set({ projectId }),
  restoreSavedSession: (session) => {
    revokePhotos(get().productPhotos);
    set({
      ...createEmptySession(),
      productPhotos: session.productPhotos,
      outputMode: session.outputMode,
      activeGenerationId: session.generationId,
      activeBatchId: session.batchId,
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
  setChangePrompt: (changePrompt) => set({ changePrompt }),
  setGenerationNote: (generationNote) => set({ generationNote }),
  setBackgroundPreset: (backgroundPreset) =>
    set({ backgroundPreset, backgroundChosen: true }),
  clearBackgroundPreset: () =>
    set({
      backgroundPreset: DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
      backgroundChosen: false,
    }),
  openBackgroundSheet: () => set({ backgroundSheetOpen: true }),
  closeBackgroundSheet: () => set({ backgroundSheetOpen: false }),
  resetSession: () => {
    revokePhotos(get().productPhotos);
    set(createEmptySession());
  },
}));

export {
  selectCanAddMorePhotos,
  selectCanGenerate,
  selectNeedsOutputChoice,
} from "@/features/flat-lay/store/flat-lay-selectors";

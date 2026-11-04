import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import { FLAT_LAY_SESSION_TITLE } from "@/features/flat-lay/constants";
import type {
  FlatLayEditorPanel,
  FlatLayGarmentKind,
  FlatLayGarmentPhoto,
  FlatLayGarmentViews,
  FlatLaySettingsSection,
} from "@/features/flat-lay/types";

type FlatLayStore = {
  top: FlatLayGarmentViews;
  bottom: FlatLayGarmentViews;
  activeGenerationId: string | null;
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
  setActiveGenerationId: (generationId: string | null) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  restoreSavedSession: (session: {
    top: FlatLayGarmentViews;
    bottom: FlatLayGarmentViews;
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
    activeGenerationId: null,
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
  setActiveGenerationId: (activeGenerationId) => set({ activeGenerationId }),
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
      activeGenerationId: session.generationId,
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

export { selectCanGenerate } from "@/features/flat-lay/store/flat-lay-selectors";

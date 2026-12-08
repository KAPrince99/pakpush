import { create } from "zustand";
import type { UploadedModel } from "@/features/models/types";
import { VIRTUAL_TRY_ON_SESSION_TITLE } from "@/features/virtual-try-on/constants";
import type {
  UploadedGlasses,
  UploadedPersonPhoto,
  VirtualTryOnEditorPanel,
  VirtualTryOnSettingsSection,
} from "@/features/virtual-try-on/types";

type VirtualTryOnStore = {
  personPhoto: UploadedPersonPhoto | null;
  selectedProductId: string | null;
  uploadedProduct: UploadedGlasses | null;
  activeGenerationId: string | null;
  changePrompt: string;
  generationNote: string;
  projectName: string;
  projectId: string | null;
  editorPanel: VirtualTryOnEditorPanel;
  settingsSection: VirtualTryOnSettingsSection | null;
  settingsScrollId: number;
  productSheetOpen: boolean;
  setEditorPanel: (panel: VirtualTryOnEditorPanel) => void;
  editSettingsSection: (section: VirtualTryOnSettingsSection) => void;
  setPersonPhoto: (photo: UploadedPersonPhoto) => void;
  clearPersonPhoto: () => void;
  setSelectedProductId: (productId: string) => void;
  setUploadedProduct: (product: UploadedGlasses) => void;
  clearSelectedProduct: () => void;
  openProductSheet: () => void;
  closeProductSheet: () => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setChangePrompt: (prompt: string) => void;
  setGenerationNote: (generationNote: string) => void;
  setProjectName: (projectName: string) => void;
  setProjectId: (projectId: string | null) => void;
  restoreSavedSession: (session: {
    personPhoto: UploadedPersonPhoto | null;
    selectedProductId: string | null;
    uploadedProduct: UploadedGlasses | null;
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

function createEmptySession() {
  return {
    personPhoto: null as UploadedModel | null,
    selectedProductId: null as string | null,
    uploadedProduct: null as UploadedGlasses | null,
    activeGenerationId: null as string | null,
    changePrompt: "",
    generationNote: "",
    projectName: VIRTUAL_TRY_ON_SESSION_TITLE,
    projectId: null as string | null,
    editorPanel: "result" as const,
    settingsSection: null as VirtualTryOnSettingsSection | null,
    settingsScrollId: 0,
    productSheetOpen: false,
  };
}

function revokeSessionPreviews(state: {
  personPhoto: UploadedModel | null;
  uploadedProduct: UploadedGlasses | null;
}) {
  revokeBlobPreview(state.personPhoto?.previewUrl);
  revokeBlobPreview(state.uploadedProduct?.previewUrl);
}

export const useVirtualTryOnStore = create<VirtualTryOnStore>((set, get) => ({
  ...createEmptySession(),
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
  setPersonPhoto: (photo) => {
    const previous = get().personPhoto?.previewUrl;
    if (previous && previous !== photo.previewUrl) {
      revokeBlobPreview(previous);
    }
    set({ personPhoto: photo });
  },
  clearPersonPhoto: () => {
    revokeBlobPreview(get().personPhoto?.previewUrl);
    set({ personPhoto: null });
  },
  setSelectedProductId: (productId) => {
    const current = get();

    if (current.selectedProductId === productId && !current.uploadedProduct) {
      set({ selectedProductId: null, uploadedProduct: null });
      return;
    }

    revokeBlobPreview(current.uploadedProduct?.previewUrl);
    set({ selectedProductId: productId, uploadedProduct: null });
  },
  setUploadedProduct: (product) => {
    revokeBlobPreview(get().uploadedProduct?.previewUrl);
    set({ uploadedProduct: product, selectedProductId: null });
  },
  clearSelectedProduct: () => {
    revokeBlobPreview(get().uploadedProduct?.previewUrl);
    set({ selectedProductId: null, uploadedProduct: null });
  },
  openProductSheet: () => set({ productSheetOpen: true }),
  closeProductSheet: () => set({ productSheetOpen: false }),
  setActiveGenerationId: (generationId) =>
    set({ activeGenerationId: generationId }),
  setChangePrompt: (prompt) => set({ changePrompt: prompt }),
  setGenerationNote: (generationNote) => set({ generationNote }),
  setProjectName: (projectName) => set({ projectName }),
  setProjectId: (projectId) => set({ projectId }),
  restoreSavedSession: (session) => {
    revokeSessionPreviews(get());
    set({
      ...createEmptySession(),
      personPhoto: session.personPhoto,
      selectedProductId: session.selectedProductId,
      uploadedProduct: session.uploadedProduct,
      activeGenerationId: session.generationId,
      projectId: session.projectId,
      projectName: session.projectName,
      editorPanel: "result",
    });
  },
  resetSession: () => {
    revokeSessionPreviews(get());
    set(createEmptySession());
  },
}));

export {
  selectCanGenerate,
  selectHasPersonPhoto,
  selectHasProduct,
} from "@/features/virtual-try-on/store/virtual-try-on-selectors";

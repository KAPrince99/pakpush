import { create } from "zustand";
import type { ModelGenerationSource } from "@/features/model-generation/types";

type ModelGenerationStore = {
  source: ModelGenerationSource | null;
  activeGenerationId: string | null;
  setSource: (source: ModelGenerationSource) => void;
  clearSource: () => void;
  setActiveGenerationId: (generationId: string | null) => void;
};

function revokeSourcePreview(source: ModelGenerationSource | null) {
  if (source?.previewUrl.startsWith("blob:")) {
    URL.revokeObjectURL(source.previewUrl);
  }
}

export const useModelGenerationStore = create<ModelGenerationStore>(
  (set, get) => ({
    source: null,
    activeGenerationId: null,
    setSource: (source) => {
      revokeSourcePreview(get().source);
      set({ source, activeGenerationId: null });
    },
    clearSource: () => {
      revokeSourcePreview(get().source);
      set({ source: null, activeGenerationId: null });
    },
    setActiveGenerationId: (generationId) =>
      set({ activeGenerationId: generationId }),
  }),
);

export const selectHasSource = (state: ModelGenerationStore) =>
  state.source !== null;

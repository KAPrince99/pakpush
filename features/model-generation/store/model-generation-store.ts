import { create } from "zustand";
import {
  MODEL_GENERATION_MAX_SOURCE_PHOTOS,
} from "@/features/model-generation/constants";
import type { ModelGenerationSource } from "@/features/model-generation/types";

type ModelGenerationStore = {
  sources: ModelGenerationSource[];
  activeGenerationId: string | null;
  changePrompt: string;
  addSources: (sources: ModelGenerationSource[]) => void;
  removeSource: (index: number) => void;
  clearSources: () => void;
  setActiveGenerationId: (generationId: string | null) => void;
  setChangePrompt: (prompt: string) => void;
};

function revokeSourcePreview(source: ModelGenerationSource) {
  if (source.previewUrl.startsWith("blob:")) {
    URL.revokeObjectURL(source.previewUrl);
  }
}

export const useModelGenerationStore = create<ModelGenerationStore>(
  (set, get) => ({
    sources: [],
    activeGenerationId: null,
    changePrompt: "",
    addSources: (incoming) => {
      const current = get().sources;
      const remaining =
        MODEL_GENERATION_MAX_SOURCE_PHOTOS - current.length;

      if (remaining <= 0) {
        for (const source of incoming) {
          revokeSourcePreview(source);
        }
        return;
      }

      const accepted = incoming.slice(0, remaining);
      const rejected = incoming.slice(remaining);

      for (const source of rejected) {
        revokeSourcePreview(source);
      }

      set({
        sources: [...current, ...accepted],
        activeGenerationId: null,
      });
    },
    removeSource: (index) => {
      const current = get().sources;
      const target = current[index];

      if (target) {
        revokeSourcePreview(target);
      }

      set({
        sources: current.filter((_, i) => i !== index),
        activeGenerationId: null,
      });
    },
    clearSources: () => {
      for (const source of get().sources) {
        revokeSourcePreview(source);
      }
      set({ sources: [], activeGenerationId: null });
    },
    setActiveGenerationId: (generationId) =>
      set({ activeGenerationId: generationId }),
    setChangePrompt: (prompt) => set({ changePrompt: prompt }),
  }),
);

export const selectHasSource = (state: ModelGenerationStore) =>
  state.sources.length > 0;

export const selectCanAddMoreSources = (state: ModelGenerationStore) =>
  state.sources.length < MODEL_GENERATION_MAX_SOURCE_PHOTOS;

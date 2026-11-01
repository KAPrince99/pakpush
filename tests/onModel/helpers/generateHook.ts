import {
  selectCanGenerate,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";

export function useMockOnModelStudioGenerate() {
  const canGenerate = useOnModelStore(selectCanGenerate);
  const isGenerating = useOnModelStore(
    (state) => state.generationStatus === "processing",
  );
  const hasGeneratedResult = useOnModelStore(
    (state) => state.hasGeneratedResult,
  );
  const stage = useOnModelStore((state) => state.generationStage);

  return {
    canStart: canGenerate && !isGenerating,
    isGenerating,
    progressMessage: isGenerating ? "Bringing your look to life" : "",
    retryActiveGeneration: () => {},
    stage,
    startGeneration: () => {},
    startedAt: null,
    hasGeneratedResult,
    activeGeneration: null,
    error: null,
  };
}

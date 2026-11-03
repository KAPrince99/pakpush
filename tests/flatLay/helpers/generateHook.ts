import {
  selectCanGenerate,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";

export function useMockFlatLayStudioGenerate() {
  const canGenerate = useFlatLayStore(selectCanGenerate);
  const isGenerating = useFlatLayStore(
    (state) => state.generationStatus === "processing",
  );
  const hasGeneratedResult = useFlatLayStore(
    (state) => state.hasGeneratedResult,
  );
  const stage = useFlatLayStore((state) => state.generationStage);
  const generationError = useFlatLayStore((state) => state.generationError);

  return {
    canStart: canGenerate && !isGenerating,
    isGenerating,
    progressMessage: isGenerating ? "Creating your flat lay" : "",
    retryActiveGeneration: () => {},
    stage,
    startGeneration: () => {},
    startedAt: null,
    hasGeneratedResult,
    activeGeneration: null,
    error: generationError ? new Error(generationError) : null,
  };
}

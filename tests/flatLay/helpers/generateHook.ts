import {
  getFlatLayResultUrl,
  getFlatLayShowGeneratedViews,
} from "@/features/flat-lay/result-url";
import {
  selectCanGenerate,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

type MockFlatLayGenerateState = {
  hasGeneratedResult: boolean;
  isGenerating: boolean;
  outputUrl: string | null;
  resultUrls: string[];
  generationError: string | null;
  productCategory: string | null;
  productType: string | null;
  status?: "pending" | "processing" | "completed" | "failed";
  stage: "preparing" | "detecting" | "generating" | "saving";
  showGeneratedViews: boolean;
  batchGenerations: FlatLayGenerationView[];
};

const idleGenerateState: MockFlatLayGenerateState = {
  hasGeneratedResult: false,
  isGenerating: false,
  outputUrl: null,
  resultUrls: [],
  generationError: null,
  productCategory: null,
  productType: null,
  status: undefined,
  stage: "preparing",
  showGeneratedViews: false,
  batchGenerations: [],
};

let mockGenerateState: MockFlatLayGenerateState = { ...idleGenerateState };

export function setMockFlatLayStudioGenerate(
  next: Partial<MockFlatLayGenerateState> = {},
) {
  const merged = { ...idleGenerateState, ...next };
  if (next.outputUrl && !next.resultUrls) {
    merged.resultUrls = [next.outputUrl];
  }
  mockGenerateState = merged;
}

export function resetMockFlatLayStudioGenerate() {
  mockGenerateState = { ...idleGenerateState };
}

export function useMockFlatLayStudioGenerate() {
  const canGenerate = useFlatLayStore(selectCanGenerate);
  const activeGenerationId = useFlatLayStore(
    (state) => state.activeGenerationId,
  );
  const activeBatchId = useFlatLayStore((state) => state.activeBatchId);
  const active = Boolean(activeGenerationId || activeBatchId);
  const isGenerating = active ? mockGenerateState.isGenerating : false;
  const batchGenerations = active ? mockGenerateState.batchGenerations : [];
  const selectedSibling = batchGenerations.find(
    (generation) => generation.id === activeGenerationId,
  );
  const outputUrl = active
    ? (selectedSibling?.outputUrl ?? mockGenerateState.outputUrl)
    : null;
  const resultUrls = active
    ? mockGenerateState.resultUrls.length > 0
      ? mockGenerateState.resultUrls
      : batchGenerations
          .map((generation) => generation.outputUrl)
          .filter((url): url is string => Boolean(url))
    : [];
  const status = active ? mockGenerateState.status : undefined;
  const hasGeneratedResult = active
    ? mockGenerateState.hasGeneratedResult
    : false;
  const showGeneratedViews =
    active &&
    (mockGenerateState.showGeneratedViews ||
      getFlatLayShowGeneratedViews({
        isBatch: Boolean(activeBatchId),
        siblingCount: batchGenerations.length,
        completedCount: batchGenerations.filter(
          (generation) =>
            generation.status === "completed" && Boolean(generation.outputUrl),
        ).length,
      }));
  const resultUrl = getFlatLayResultUrl({
    status,
    isGenerating,
    outputUrl,
  });

  return {
    activeBatchId,
    activeGeneration: null,
    batchGenerations,
    canStart: canGenerate && !isGenerating,
    error: null,
    generationError: active ? mockGenerateState.generationError : null,
    hasGeneratedResult,
    isGenerating,
    outputUrl,
    productCategory: active ? mockGenerateState.productCategory : null,
    productType: active ? mockGenerateState.productType : null,
    progressMessage: isGenerating ? "Creating your product photo" : "",
    resultUrl,
    resultUrls,
    retryActiveGeneration: () => {},
    showGeneratedViews,
    stage: mockGenerateState.stage,
    startGeneration: () => {},
    startedAt: null,
    status,
  };
}

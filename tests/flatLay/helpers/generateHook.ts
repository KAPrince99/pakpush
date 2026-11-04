import { getFlatLayResultUrl } from "@/features/flat-lay/result-url";
import {
  selectCanGenerate,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";

type MockFlatLayGenerateState = {
  hasGeneratedResult: boolean;
  isGenerating: boolean;
  outputUrl: string | null;
  generationError: string | null;
  productCategory: string | null;
  productType: string | null;
  status?: "pending" | "processing" | "completed" | "failed";
  stage: "preparing" | "detecting" | "generating" | "saving";
};

const idleGenerateState: MockFlatLayGenerateState = {
  hasGeneratedResult: false,
  isGenerating: false,
  outputUrl: null,
  generationError: null,
  productCategory: null,
  productType: null,
  status: undefined,
  stage: "preparing",
};

let mockGenerateState: MockFlatLayGenerateState = { ...idleGenerateState };

export function setMockFlatLayStudioGenerate(
  next: Partial<MockFlatLayGenerateState> = {},
) {
  mockGenerateState = { ...idleGenerateState, ...next };
}

export function resetMockFlatLayStudioGenerate() {
  mockGenerateState = { ...idleGenerateState };
}

export function useMockFlatLayStudioGenerate() {
  const canGenerate = useFlatLayStore(selectCanGenerate);
  const activeGenerationId = useFlatLayStore(
    (state) => state.activeGenerationId,
  );
  const active = Boolean(activeGenerationId);
  const isGenerating = active ? mockGenerateState.isGenerating : false;
  const outputUrl = active ? mockGenerateState.outputUrl : null;
  const status = active ? mockGenerateState.status : undefined;
  const hasGeneratedResult = active
    ? mockGenerateState.hasGeneratedResult
    : false;
  const resultUrl = getFlatLayResultUrl({
    status,
    isGenerating,
    outputUrl,
  });

  return {
    activeGeneration: null,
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
    retryActiveGeneration: () => {},
    stage: mockGenerateState.stage,
    startGeneration: () => {},
    startedAt: null,
    status,
  };
}

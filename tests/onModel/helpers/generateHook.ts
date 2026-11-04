import {
  getOnModelBackIsGenerating,
  getOnModelResultUrl,
  getOnModelShowGeneratedViews,
} from "@/features/on-model/result-url";
import {
  selectCanGenerate,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";

type MockOnModelGenerateState = {
  hasGeneratedResult: boolean;
  isGenerating: boolean;
  outputUrl: string | null;
  outputBackUrl: string | null;
  generationError: string | null;
  status?: "pending" | "processing" | "completed" | "failed";
  stage: "preparing" | "generating" | "saving";
};

const idleGenerateState: MockOnModelGenerateState = {
  hasGeneratedResult: false,
  isGenerating: false,
  outputUrl: null,
  outputBackUrl: null,
  generationError: null,
  status: undefined,
  stage: "preparing",
};

let mockGenerateState: MockOnModelGenerateState = { ...idleGenerateState };

export function setMockOnModelStudioGenerate(
  next: Partial<MockOnModelGenerateState> = {},
) {
  mockGenerateState = { ...idleGenerateState, ...next };
}

export function resetMockOnModelStudioGenerate() {
  mockGenerateState = { ...idleGenerateState };
}

export function useMockOnModelStudioGenerate() {
  const canGenerate = useOnModelStore(selectCanGenerate);
  const activeGenerationId = useOnModelStore(
    (state) => state.activeGenerationId,
  );
  const resultView = useOnModelStore((state) => state.resultView);
  const outputChoice = useOnModelStore((state) => state.outputChoice);
  const active = Boolean(activeGenerationId);
  const isGenerating = active ? mockGenerateState.isGenerating : false;
  const outputUrl = active ? mockGenerateState.outputUrl : null;
  const outputBackUrl = active ? mockGenerateState.outputBackUrl : null;
  const status = active ? mockGenerateState.status : undefined;
  const hasGeneratedResult = active
    ? mockGenerateState.hasGeneratedResult
    : false;
  const resultState = {
    status,
    isGenerating,
    resultView,
    outputUrl,
    outputBackUrl,
    outputChoice,
  };
  const resultUrl = getOnModelResultUrl(resultState);
  const postImageUrls =
    outputUrl && outputBackUrl ? [outputUrl, outputBackUrl] : undefined;

  return {
    activeGeneration: null,
    backIsGenerating: getOnModelBackIsGenerating(resultState),
    canStart: canGenerate && !isGenerating,
    error: null,
    generationError: active ? mockGenerateState.generationError : null,
    hasGeneratedResult,
    isGenerating,
    outputBackUrl,
    outputUrl,
    postImageUrls,
    progressMessage: isGenerating ? "Bringing your look to life" : "",
    resultUrl,
    retryActiveGeneration: () => {},
    showGeneratedViews: getOnModelShowGeneratedViews(resultState),
    stage: mockGenerateState.stage,
    startGeneration: () => {},
    startedAt: null,
    status,
  };
}

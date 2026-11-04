import { vi } from "vitest";
import { getImageReferenceProgressMessage } from "@/features/image-reference/constants";
import { getImageReferenceResultUrl } from "@/features/image-reference/result-url";
import {
  selectCanGenerate,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import { toImageReferenceGenerationView } from "@/services/image-reference-generations/image-reference-generation-view";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

export const startGeneration = vi.fn();
export const retryActiveGeneration = vi.fn();

type MockImageReferenceGenerateState = {
  hasGeneratedResult: boolean;
  isGenerating: boolean;
  outputUrl: string | null;
  generationError: string | null;
  status?: "pending" | "processing" | "completed" | "failed";
  stage: "preparing" | "generating" | "saving";
};

const idleGenerateState: MockImageReferenceGenerateState = {
  hasGeneratedResult: false,
  isGenerating: false,
  outputUrl: null,
  generationError: null,
  status: undefined,
  stage: "preparing",
};

let mockGenerateState: MockImageReferenceGenerateState = {
  ...idleGenerateState,
};

export function setMockImageReferenceStudioGenerate(
  next: Partial<MockImageReferenceGenerateState> = {},
) {
  mockGenerateState = { ...idleGenerateState, ...next };
}

export function resetMockImageReferenceStudioGenerate() {
  mockGenerateState = { ...idleGenerateState };
}

export function setCompletedImageReferenceLook(
  outputUrl = "https://cdn.example.com/look.jpg",
) {
  setMockImageReferenceStudioGenerate({
    hasGeneratedResult: true,
    outputUrl,
    status: "completed",
    stage: "saving",
  });
  useImageReferenceStore.setState({ activeGenerationId: "gen-ready" });
}

export function setMockActiveGeneration(
  generation: ImageReferenceGeneration | null,
) {
  if (!generation) {
    resetMockImageReferenceStudioGenerate();
    useImageReferenceStore.setState({ activeGenerationId: null });
    return;
  }

  const view = toImageReferenceGenerationView(generation);
  const isGenerating =
    view.status === "pending" || view.status === "processing";

  setMockImageReferenceStudioGenerate({
    hasGeneratedResult: view.status === "completed" && Boolean(view.outputUrl),
    isGenerating,
    outputUrl: view.outputUrl,
    generationError: view.error,
    status: view.status,
    stage: view.stage,
  });
  useImageReferenceStore.setState({ activeGenerationId: view.id });
}

export function useMockImageReferenceStudioGenerate() {
  const canGenerate = useImageReferenceStore(selectCanGenerate);
  const activeGenerationId = useImageReferenceStore(
    (state) => state.activeGenerationId,
  );
  const active = Boolean(activeGenerationId);
  const isGenerating = active ? mockGenerateState.isGenerating : false;
  const outputUrl = active ? mockGenerateState.outputUrl : null;
  const status = active ? mockGenerateState.status : undefined;
  const hasGeneratedResult = active
    ? mockGenerateState.hasGeneratedResult
    : false;
  const generationError = active ? mockGenerateState.generationError : null;
  const resultUrl = getImageReferenceResultUrl({
    status,
    isGenerating,
    outputUrl,
  });
  const progressStatus =
    !status || status === "pending" || status === "processing"
      ? "processing"
      : status;

  return {
    activeGeneration: null,
    activeGenerationId: activeGenerationId,
    canGenerate,
    canStart: canGenerate && !isGenerating,
    error: null,
    generationError,
    hasGeneratedResult,
    isGenerating,
    isStarting: false,
    outputUrl,
    progressMessage: isGenerating
      ? getImageReferenceProgressMessage(progressStatus, mockGenerateState.stage)
      : "",
    resultUrl,
    retryActiveGeneration,
    stage: mockGenerateState.stage,
    startGeneration,
    startedAt: null,
    status,
  };
}

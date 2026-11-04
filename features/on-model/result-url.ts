import type { OnModelOutputChoice, OnModelResultView } from "@/features/on-model/types";

type OnModelResultState = {
  status?: "pending" | "processing" | "completed" | "failed";
  isGenerating: boolean;
  resultView: OnModelResultView;
  outputUrl: string | null;
  outputBackUrl: string | null;
  outputChoice: OnModelOutputChoice;
};

export function getOnModelResultUrl(state: OnModelResultState) {
  const frontIsVisible =
    state.status === "completed" ||
    (state.isGenerating && Boolean(state.outputUrl));

  if (!frontIsVisible) {
    return null;
  }

  if (state.resultView === "back" && state.outputBackUrl) {
    return state.outputBackUrl;
  }

  return state.outputUrl;
}

export function getOnModelBackIsGenerating(state: OnModelResultState) {
  return (
    state.isGenerating &&
    state.outputChoice === "front_and_back" &&
    Boolean(state.outputUrl) &&
    !state.outputBackUrl
  );
}

export function getOnModelShowGeneratedViews(state: OnModelResultState) {
  const pairIsReady =
    state.status === "completed" &&
    Boolean(state.outputUrl && state.outputBackUrl);

  return pairIsReady || getOnModelBackIsGenerating(state);
}

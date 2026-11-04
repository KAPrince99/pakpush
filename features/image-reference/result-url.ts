type ImageReferenceResultState = {
  status?: "pending" | "processing" | "completed" | "failed";
  isGenerating: boolean;
  outputUrl: string | null;
};

export function getImageReferenceResultUrl(state: ImageReferenceResultState) {
  const isVisible =
    state.status === "completed" ||
    (state.isGenerating && Boolean(state.outputUrl));

  if (!isVisible) {
    return null;
  }

  return state.outputUrl;
}

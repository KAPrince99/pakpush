type FlatLayResultState = {
  status?: "pending" | "processing" | "completed" | "failed";
  isGenerating: boolean;
  outputUrl: string | null;
};

export function getFlatLayResultUrl(state: FlatLayResultState) {
  const isVisible =
    state.status === "completed" ||
    (state.isGenerating && Boolean(state.outputUrl));

  if (!isVisible) {
    return null;
  }

  return state.outputUrl;
}

/** Separate batches swap the left rail to selectable generated thumbs (like On-Model front/back). */
export function getFlatLayShowGeneratedViews(state: {
  isBatch: boolean;
  siblingCount: number;
  completedCount: number;
}) {
  return (
    state.isBatch &&
    state.siblingCount > 0 &&
    (state.completedCount > 0 || state.siblingCount > state.completedCount)
  );
}

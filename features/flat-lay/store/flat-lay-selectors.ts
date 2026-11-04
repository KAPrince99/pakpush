import type { FlatLayGarmentViews } from "@/features/flat-lay/types";

type FlatLayGenerateState = {
  top: FlatLayGarmentViews;
};

export const selectCanGenerate = (state: FlatLayGenerateState) =>
  Boolean(state.top.front?.confirmed);

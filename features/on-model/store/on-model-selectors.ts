import { hasActiveModel } from "@/features/models/get-active-model";
import type { UploadedModel } from "@/features/models/types";
import type { OnModelGarmentViews } from "@/features/on-model/types";

type OnModelGenerateState = {
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: OnModelGarmentViews;
  bottom: OnModelGarmentViews;
};

export const selectHasActiveModel = (state: OnModelGenerateState) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: OnModelGenerateState) =>
  hasActiveModel(state) &&
  Boolean(state.top.front?.confirmed && state.bottom.front?.confirmed);

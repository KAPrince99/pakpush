import { hasActiveModel } from "@/features/models/get-active-model";
import { hasAnyOnModelGarment } from "@/features/on-model/garment-ready";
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
  hasActiveModel(state) && hasAnyOnModelGarment(state.top, state.bottom);

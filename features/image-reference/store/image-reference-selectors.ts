import { hasActiveModel } from "@/features/models/get-active-model";
import type { UploadedModel } from "@/features/models/types";
import type { GarmentViews, UploadedReference } from "@/features/image-reference/types";

type ImageReferenceGenerateState = {
  reference: UploadedReference | null;
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: GarmentViews;
  bottom: GarmentViews;
};

export const selectHasReference = (state: ImageReferenceGenerateState) =>
  state.reference !== null;

export const selectHasActiveModel = (state: ImageReferenceGenerateState) =>
  hasActiveModel(state);

export const selectCanGenerate = (state: ImageReferenceGenerateState) =>
  state.reference !== null &&
  Boolean(state.top.front?.confirmed || state.bottom.front?.confirmed);

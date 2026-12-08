import type { UploadedModel } from "@/features/models/types";
import type { UploadedGlasses } from "@/features/virtual-try-on/types";

type VirtualTryOnGenerateState = {
  personPhoto: UploadedModel | null;
  selectedProductId: string | null;
  uploadedProduct: UploadedGlasses | null;
};

export const selectHasPersonPhoto = (state: VirtualTryOnGenerateState) =>
  state.personPhoto !== null;

export const selectHasProduct = (state: VirtualTryOnGenerateState) =>
  state.uploadedProduct !== null || state.selectedProductId !== null;

export const selectCanGenerate = (state: VirtualTryOnGenerateState) =>
  selectHasPersonPhoto(state) && selectHasProduct(state);

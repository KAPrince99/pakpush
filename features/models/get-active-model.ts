import type { ActiveModel, UploadedModel } from "@/features/models/types";
import { getModelById } from "@/features/models/catalog";

type ModelSelectionState = {
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
};

export function getActiveModel(state: ModelSelectionState): ActiveModel | null {
  if (state.uploadedModel) {
    return {
      imageUrl: state.uploadedModel.previewUrl,
      name: state.uploadedModel.fileName,
      source: "upload",
    };
  }

  if (state.selectedModelId) {
    const model = getModelById(state.selectedModelId);

    if (!model) {
      return null;
    }

    return {
      imageUrl: model.imageUrl,
      name: model.name,
      source: "preset",
    };
  }

  return null;
}

export function hasActiveModel(state: ModelSelectionState): boolean {
  return state.uploadedModel !== null || state.selectedModelId !== null;
}

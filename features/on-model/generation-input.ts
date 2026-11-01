import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { ON_MODEL_SESSION_TITLE } from "@/features/on-model/constants";
import type {
  OnModelGarmentViews,
  OnModelOutputChoice,
} from "@/features/on-model/types";
import type { UploadedModel } from "@/features/models/types";
import type { CreateOnModelGenerationActionInput } from "@/schemas/on-model/on-model-generation.schema";

function isOnModelPresetId(
  id: string,
): id is NonNullable<CreateOnModelGenerationActionInput["modelRef"]> {
  return (IMAGE_REFERENCE_MODEL_IDS as readonly string[]).includes(id);
}

export function buildOnModelGenerationInput(input: {
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: OnModelGarmentViews;
  bottom: OnModelGarmentViews;
  projectName: string;
  projectId: string | null;
  outputChoice: OnModelOutputChoice;
}): CreateOnModelGenerationActionInput | null {
  if (!input.top.front?.confirmed || !input.bottom.front?.confirmed) {
    return null;
  }

  const garments = {
    topFrontFile: input.top.front.file,
    bottomFrontFile: input.bottom.front.file,
    ...(input.top.back ? { topBackFile: input.top.back.file } : {}),
    ...(input.bottom.back ? { bottomBackFile: input.bottom.back.file } : {}),
  };
  const project = {
    projectName: input.projectName.trim() || ON_MODEL_SESSION_TITLE,
    outputChoice: input.outputChoice,
    ...(input.projectId ? { projectId: input.projectId } : {}),
  };

  if (input.uploadedModel) {
    return {
      modelSource: "upload",
      modelFile: input.uploadedModel.file,
      ...garments,
      ...project,
    };
  }

  if (input.selectedModelId && isOnModelPresetId(input.selectedModelId)) {
    return {
      modelSource: "preset",
      modelRef: input.selectedModelId,
      ...garments,
      ...project,
    };
  }

  return null;
}

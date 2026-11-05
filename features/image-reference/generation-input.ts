import {
  IMAGE_REFERENCE_MODEL_IDS,
  IMAGE_REFERENCE_SESSION_TITLE,
} from "@/features/image-reference/constants";
import type { GarmentViews, UploadedReference } from "@/features/image-reference/types";
import type { UploadedModel } from "@/features/models/types";
import type { CreateImageReferenceGenerationActionInput } from "@/schemas/image-reference/image-reference-generation.schema";

function isImageReferenceModelId(
  id: string,
): id is NonNullable<CreateImageReferenceGenerationActionInput["modelRef"]> {
  return (IMAGE_REFERENCE_MODEL_IDS as readonly string[]).includes(id);
}

export function buildImageReferenceGenerationInput(input: {
  reference: UploadedReference | null;
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: GarmentViews;
  bottom: GarmentViews;
  projectName: string;
  projectId: string | null;
  generationNote: string;
}): CreateImageReferenceGenerationActionInput | null {
  if (!input.reference) {
    return null;
  }

  if (!input.top.front?.confirmed && !input.bottom.front?.confirmed) {
    return null;
  }

  const note = input.generationNote.trim();
  const garmentFiles = {
    ...(input.top.front?.confirmed
      ? { topFrontFile: input.top.front.file }
      : {}),
    ...(input.top.front?.confirmed && input.top.back
      ? { topBackFile: input.top.back.file }
      : {}),
    ...(input.bottom.front?.confirmed
      ? { bottomFrontFile: input.bottom.front.file }
      : {}),
    ...(input.bottom.front?.confirmed && input.bottom.back
      ? { bottomBackFile: input.bottom.back.file }
      : {}),
  };
  const project = {
    projectName: input.projectName.trim() || IMAGE_REFERENCE_SESSION_TITLE,
    ...(note ? { generationNote: note } : {}),
    ...(input.projectId ? { projectId: input.projectId } : {}),
  };

  if (input.uploadedModel) {
    return {
      referenceFile: input.reference.file,
      modelSource: "upload",
      modelFile: input.uploadedModel.file,
      ...garmentFiles,
      ...project,
    };
  }

  if (input.selectedModelId && isImageReferenceModelId(input.selectedModelId)) {
    return {
      referenceFile: input.reference.file,
      modelSource: "preset",
      modelRef: input.selectedModelId,
      ...garmentFiles,
      ...project,
    };
  }

  return {
    referenceFile: input.reference.file,
    modelSource: "none",
    ...garmentFiles,
    ...project,
  };
}

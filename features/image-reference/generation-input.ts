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

/** Client payload for POST /api/image-reference/generations (multipart). */
export type ImageReferenceCreateClientInput =
  CreateImageReferenceGenerationActionInput;

export function buildImageReferenceGenerationInput(input: {
  reference: UploadedReference | null;
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: GarmentViews;
  bottom: GarmentViews;
  projectName: string;
  projectId: string | null;
  generationNote: string;
}): ImageReferenceCreateClientInput | null {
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

export function imageReferenceCreateInputToFormData(
  input: ImageReferenceCreateClientInput,
): FormData {
  const form = new FormData();
  form.set("modelSource", input.modelSource);
  form.set("projectName", input.projectName);
  form.append("referenceFile", input.referenceFile);

  if (input.modelRef) {
    form.set("modelRef", input.modelRef);
  }
  if (input.modelFile) {
    form.append("modelFile", input.modelFile);
  }
  if (input.topFrontFile) {
    form.append("topFrontFile", input.topFrontFile);
  }
  if (input.topBackFile) {
    form.append("topBackFile", input.topBackFile);
  }
  if (input.bottomFrontFile) {
    form.append("bottomFrontFile", input.bottomFrontFile);
  }
  if (input.bottomBackFile) {
    form.append("bottomBackFile", input.bottomBackFile);
  }
  if (input.projectId) {
    form.set("projectId", input.projectId);
  }
  if (input.generationNote) {
    form.set("generationNote", input.generationNote);
  }

  return form;
}

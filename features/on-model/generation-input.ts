import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import type { OnModelBackgroundSceneId } from "@/features/on-model/background-scenes";
import { ON_MODEL_SESSION_TITLE } from "@/features/on-model/constants";
import { hasAnyOnModelGarment } from "@/features/on-model/garment-ready";
import type {
  OnModelGarmentViews,
  OnModelOutputChoice,
} from "@/features/on-model/types";
import type { UploadedModel } from "@/features/models/types";
import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";
import type { CreateOnModelGenerationActionInput } from "@/schemas/on-model/on-model-generation.schema";

function isOnModelPresetId(
  id: string,
): id is NonNullable<CreateOnModelGenerationActionInput["modelRef"]> {
  return (IMAGE_REFERENCE_MODEL_IDS as readonly string[]).includes(id);
}

/** Client payload for POST /api/on-model/generations (multipart). */
export type OnModelCreateClientInput = CreateOnModelGenerationActionInput;

export function buildOnModelGenerationInput(input: {
  selectedModelId: string | null;
  uploadedModel: UploadedModel | null;
  top: OnModelGarmentViews;
  bottom: OnModelGarmentViews;
  projectName: string;
  projectId: string | null;
  outputChoice: OnModelOutputChoice;
  generationNote: string;
  backgroundPreset: StudioBackgroundPreset;
  backgroundSceneId?: OnModelBackgroundSceneId | null;
}): OnModelCreateClientInput | null {
  if (!hasAnyOnModelGarment(input.top, input.bottom)) {
    return null;
  }

  const note = input.generationNote.trim();
  const garments = {
    ...(input.top.front?.confirmed
      ? { topFrontFile: input.top.front.file }
      : {}),
    ...(input.bottom.front?.confirmed
      ? { bottomFrontFile: input.bottom.front.file }
      : {}),
    ...(input.top.back ? { topBackFile: input.top.back.file } : {}),
    ...(input.bottom.back ? { bottomBackFile: input.bottom.back.file } : {}),
  };
  const project = {
    projectName: input.projectName.trim() || ON_MODEL_SESSION_TITLE,
    outputChoice: input.outputChoice,
    ...(input.backgroundSceneId
      ? { backgroundSceneId: input.backgroundSceneId }
      : { backgroundPreset: input.backgroundPreset }),
    ...(note ? { generationNote: note } : {}),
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

export function onModelCreateInputToFormData(
  input: OnModelCreateClientInput,
): FormData {
  const form = new FormData();
  form.set("modelSource", input.modelSource);
  form.set("outputChoice", input.outputChoice);
  form.set("projectName", input.projectName);

  if (input.modelRef) {
    form.set("modelRef", input.modelRef);
  }
  if (input.modelFile) {
    form.append("modelFile", input.modelFile);
  }
  if (input.topFrontFile) {
    form.append("topFrontFile", input.topFrontFile);
  }
  if (input.bottomFrontFile) {
    form.append("bottomFrontFile", input.bottomFrontFile);
  }
  if (input.topBackFile) {
    form.append("topBackFile", input.topBackFile);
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
  if (input.backgroundPreset) {
    form.set("backgroundPreset", input.backgroundPreset);
  }
  if (input.backgroundSceneId) {
    form.set("backgroundSceneId", input.backgroundSceneId);
  }

  return form;
}

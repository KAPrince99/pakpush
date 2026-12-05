import { FLAT_LAY_SESSION_TITLE } from "@/features/flat-lay/constants";
import type {
  FlatLayClientOutputMode,
  FlatLayMultiProductDetection,
  FlatLayProductPhoto,
} from "@/features/flat-lay/types";
import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";

/** Client payload for POST /api/flat-lay/generations (multipart). */
export type FlatLayCreateClientInput = {
  productFiles: File[];
  outputMode: "single" | "separate" | "combined";
  batchId?: string | null;
  multiDetection?: FlatLayMultiProductDetection;
  projectName: string;
  projectId?: string;
  generationNote?: string;
  backgroundPreset: StudioBackgroundPreset;
};

export function buildFlatLayGenerationInput(input: {
  productPhotos: FlatLayProductPhoto[];
  outputMode: FlatLayClientOutputMode;
  multiDetection: FlatLayMultiProductDetection | null;
  projectName: string;
  projectId: string | null;
  generationNote: string;
  backgroundPreset: StudioBackgroundPreset;
}): FlatLayCreateClientInput | null {
  const photos = input.productPhotos.filter((photo) => photo.confirmed);

  if (photos.length < 1) {
    return null;
  }

  const note = input.generationNote.trim();
  const shared = {
    backgroundPreset: input.backgroundPreset,
    ...(note ? { generationNote: note } : {}),
    ...(input.projectId ? { projectId: input.projectId } : {}),
  };

  if (photos.length === 1) {
    return {
      productFiles: photos.map((photo) => photo.file),
      outputMode: "single" as const,
      projectName: input.projectName.trim() || FLAT_LAY_SESSION_TITLE,
      ...shared,
    };
  }

  if (input.outputMode !== "separate" && input.outputMode !== "combined") {
    return null;
  }

  return {
    productFiles: photos.map((photo) => photo.file),
    outputMode: input.outputMode,
    ...(input.multiDetection ? { multiDetection: input.multiDetection } : {}),
    projectName: input.projectName.trim() || FLAT_LAY_SESSION_TITLE,
    ...shared,
  };
}

export function flatLayCreateInputToFormData(
  input: FlatLayCreateClientInput,
): FormData {
  const form = new FormData();
  for (const file of input.productFiles) {
    form.append("productFiles", file);
  }
  form.set("outputMode", input.outputMode);
  form.set("projectName", input.projectName);
  form.set("backgroundPreset", input.backgroundPreset);
  if (input.projectId) {
    form.set("projectId", input.projectId);
  }
  if (input.generationNote) {
    form.set("generationNote", input.generationNote);
  }
  if (input.batchId) {
    form.set("batchId", input.batchId);
  }
  if (input.multiDetection) {
    form.set("multiDetection", JSON.stringify(input.multiDetection));
  }
  return form;
}

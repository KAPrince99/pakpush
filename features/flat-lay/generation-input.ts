import { FLAT_LAY_SESSION_TITLE } from "@/features/flat-lay/constants";
import type {
  FlatLayClientOutputMode,
  FlatLayMultiProductDetection,
  FlatLayProductPhoto,
} from "@/features/flat-lay/types";
import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";
import type { CreateFlatLayGenerationActionInput } from "@/schemas/flat-lay/flat-lay-generation.schema";

export function buildFlatLayGenerationInput(input: {
  productPhotos: FlatLayProductPhoto[];
  outputMode: FlatLayClientOutputMode;
  multiDetection: FlatLayMultiProductDetection | null;
  projectName: string;
  projectId: string | null;
  generationNote: string;
  backgroundPreset: StudioBackgroundPreset;
}): CreateFlatLayGenerationActionInput | null {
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

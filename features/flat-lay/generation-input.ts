import { FLAT_LAY_SESSION_TITLE } from "@/features/flat-lay/constants";
import type { StudioGarmentViews } from "@/features/studio-shell/types";
import type { CreateFlatLayGenerationActionInput } from "@/schemas/flat-lay/flat-lay-generation.schema";

export function buildFlatLayGenerationInput(input: {
  top: StudioGarmentViews;
  bottom: StudioGarmentViews;
  projectName: string;
  projectId: string | null;
}): CreateFlatLayGenerationActionInput | null {
  if (!input.top.front?.confirmed) {
    return null;
  }

  return {
    topFrontFile: input.top.front.file,
    ...(input.top.back ? { topBackFile: input.top.back.file } : {}),
    ...(input.bottom.front?.confirmed
      ? { bottomFrontFile: input.bottom.front.file }
      : {}),
    ...(input.bottom.back ? { bottomBackFile: input.bottom.back.file } : {}),
    projectName: input.projectName.trim() || FLAT_LAY_SESSION_TITLE,
    ...(input.projectId ? { projectId: input.projectId } : {}),
  };
}

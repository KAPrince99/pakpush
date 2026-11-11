import type { OnModelBackgroundSceneId } from "@/features/on-model/background-scenes";
import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";

export type BrandSettings = {
  backgroundPreset: StudioBackgroundPreset | null;
  onModelBackgroundSceneId: OnModelBackgroundSceneId | null;
  modelId: string | null;
  updatedAt: string | null;
};

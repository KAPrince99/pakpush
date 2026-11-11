import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";

export type BrandSettings = {
  backgroundPreset: StudioBackgroundPreset | null;
  modelId: string | null;
  updatedAt: string | null;
};

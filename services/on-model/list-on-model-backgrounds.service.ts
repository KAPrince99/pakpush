import "server-only";

import { ON_MODEL_BACKGROUND_SCENES } from "@/features/on-model/background-scenes";
import { STUDIO_BACKGROUND_PRESETS } from "@/features/studio-shell/generation-options";

export type OnModelBackgroundOption = {
  id: string;
  label: string;
  kind: "preset" | "scene";
};

export function listOnModelBackgrounds(): OnModelBackgroundOption[] {
  return [
    ...STUDIO_BACKGROUND_PRESETS.map((preset) => ({
      id: preset.id,
      label: preset.label,
      kind: "preset" as const,
    })),
    ...ON_MODEL_BACKGROUND_SCENES.map((scene) => ({
      id: scene.id,
      label: scene.label,
      kind: "scene" as const,
    })),
  ];
}

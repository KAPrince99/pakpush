import type { BrandSettings } from "@/features/brand/types";
import {
  isOnModelBackgroundSceneId,
  type OnModelBackgroundSceneId,
} from "@/features/on-model/background-scenes";
import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";

type BrandDefaultsCache = {
  backgroundPreset: StudioBackgroundPreset | null;
  onModelBackgroundSceneId: OnModelBackgroundSceneId | null;
  modelId: string | null;
};

const EMPTY: BrandDefaultsCache = {
  backgroundPreset: null,
  onModelBackgroundSceneId: null,
  modelId: null,
};

let cache: BrandDefaultsCache = EMPTY;

function isBackgroundPreset(
  value: string | null | undefined,
): value is StudioBackgroundPreset {
  return (
    value === "white" ||
    value === "soft_grey" ||
    value === "ivory" ||
    value === "terracotta" ||
    value === "soft_black"
  );
}

export function setBrandDefaultsCache(
  settings: Pick<
    BrandSettings,
    "backgroundPreset" | "onModelBackgroundSceneId" | "modelId"
  > | null,
) {
  if (!settings) {
    cache = EMPTY;
    return;
  }

  cache = {
    backgroundPreset: isBackgroundPreset(settings.backgroundPreset)
      ? settings.backgroundPreset
      : null,
    onModelBackgroundSceneId: isOnModelBackgroundSceneId(
      settings.onModelBackgroundSceneId,
    )
      ? settings.onModelBackgroundSceneId
      : null,
    modelId: settings.modelId,
  };
}

export function getBrandBackgroundPreset(): StudioBackgroundPreset | null {
  return cache.backgroundPreset;
}

export function getBrandOnModelBackgroundSceneId(): OnModelBackgroundSceneId | null {
  return cache.onModelBackgroundSceneId;
}

export function getBrandModelId(): string | null {
  return cache.modelId;
}

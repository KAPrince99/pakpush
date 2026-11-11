import { beforeEach, describe, expect, it } from "vitest";
import { setBrandDefaultsCache } from "@/features/brand/brand-defaults-cache";
import { seedBrandDefaultsIntoOpenStudios } from "@/features/brand/seed-brand-defaults";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import {
  DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
  DEFAULT_ON_MODEL_BACKGROUND_PRESET,
} from "@/features/studio-shell/generation-options";

describe("seedBrandDefaultsIntoOpenStudios", () => {
  beforeEach(() => {
    setBrandDefaultsCache(null);
    useFlatLayStore.getState().resetSession();
    useOnModelStore.getState().resetSession();
    useImageReferenceStore.getState().resetSession();
  });

  it("seeds untouched studios from brand cache", () => {
    setBrandDefaultsCache({
      backgroundPreset: "terracotta",
      onModelBackgroundSceneId: null,
      modelId: "diego",
    });

    // Reset again so createEmptySession reads the cache.
    useFlatLayStore.getState().resetSession();
    useOnModelStore.getState().resetSession();
    useImageReferenceStore.getState().resetSession();

    expect(useFlatLayStore.getState().backgroundPreset).toBe("terracotta");
    expect(useFlatLayStore.getState().backgroundChosen).toBe(true);
    expect(useOnModelStore.getState().backgroundPreset).toBe("terracotta");
    expect(useOnModelStore.getState().selectedModelId).toBe("diego");
    expect(useImageReferenceStore.getState().selectedModelId).toBe("diego");
  });

  it("does not override a background the user already chose", () => {
    useFlatLayStore.getState().setBackgroundPreset("soft_grey");
    useOnModelStore.getState().setBackgroundPreset("soft_black");
    useOnModelStore.getState().setSelectedModelId("amani");
    useImageReferenceStore.getState().setSelectedModelId("iris");

    setBrandDefaultsCache({
      backgroundPreset: "ivory",
      onModelBackgroundSceneId: null,
      modelId: "diego",
    });
    seedBrandDefaultsIntoOpenStudios();

    expect(useFlatLayStore.getState().backgroundPreset).toBe("soft_grey");
    expect(useOnModelStore.getState().backgroundPreset).toBe("soft_black");
    expect(useOnModelStore.getState().selectedModelId).toBe("amani");
    expect(useImageReferenceStore.getState().selectedModelId).toBe("iris");
  });

  it("seeds only when sessions are still on built-in defaults", () => {
    expect(useFlatLayStore.getState().backgroundPreset).toBe(
      DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
    );
    expect(useOnModelStore.getState().backgroundPreset).toBe(
      DEFAULT_ON_MODEL_BACKGROUND_PRESET,
    );

    setBrandDefaultsCache({
      backgroundPreset: "soft_black",
      onModelBackgroundSceneId: null,
      modelId: "ren",
    });
    seedBrandDefaultsIntoOpenStudios();

    expect(useFlatLayStore.getState().backgroundPreset).toBe("soft_black");
    expect(useOnModelStore.getState().backgroundPreset).toBe("soft_black");
    expect(useOnModelStore.getState().selectedModelId).toBe("ren");
    expect(useImageReferenceStore.getState().selectedModelId).toBe("ren");
  });

  it("seeds On-Model scene without changing Flat Lay plain default", () => {
    setBrandDefaultsCache({
      backgroundPreset: "terracotta",
      onModelBackgroundSceneId: "red-gallery",
      modelId: null,
    });
    seedBrandDefaultsIntoOpenStudios();

    expect(useFlatLayStore.getState().backgroundPreset).toBe("terracotta");
    expect(useOnModelStore.getState().backgroundSceneId).toBe("red-gallery");
    expect(useOnModelStore.getState().backgroundChosen).toBe(true);
    expect(useOnModelStore.getState().backgroundPreset).toBe(
      DEFAULT_ON_MODEL_BACKGROUND_PRESET,
    );
  });
});

import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { ON_MODEL_BACKGROUND_SCENE_IDS } from "@/features/on-model/background-scenes";
import { STUDIO_BACKGROUND_PRESET_IDS } from "@/features/studio-shell/generation-options";
import { createAgentActor } from "@/services/actors/create-agent-actor";
import { listOnModelBackgrounds } from "@/services/on-model/list-on-model-backgrounds.service";
import { listOnModelModelsForActor } from "@/services/on-model/list-on-model-models.service";

describe("On-Model model and background lists", () => {
  it("lists the six On-Model preset models separately from backgrounds", () => {
    const models = listOnModelModelsForActor(createAgentActor("user-1"));

    expect(models.map((model) => model.id)).toEqual([
      ...IMAGE_REFERENCE_MODEL_IDS,
    ]);
    expect(models.every((model) => model.name && model.imageUrl)).toBe(true);
  });

  it("lists studio presets and On-Model scenes as backgrounds", () => {
    const backgrounds = listOnModelBackgrounds();

    expect(backgrounds.filter((item) => item.kind === "preset").map((item) => item.id)).toEqual(
      [...STUDIO_BACKGROUND_PRESET_IDS],
    );
    expect(backgrounds.filter((item) => item.kind === "scene").map((item) => item.id)).toEqual(
      [...ON_MODEL_BACKGROUND_SCENE_IDS],
    );
  });
});

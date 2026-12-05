import { describe, expect, it } from "vitest";
import { buildOnModelCaptionHints } from "@/services/captions/build-on-model-hints";
import type { OnModelGeneration } from "@/types/on-model-generation";

function makeOnModel(
  overrides: Partial<OnModelGeneration> = {},
): OnModelGeneration {
  return {
    id: "om-1",
    user_id: "user-1",
    project_id: null,
    model_ref: null,
    model_source: null,
    model_image_url: null,
    top_front_url: null,
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    status: "completed",
    stage: "saving",
    output_url: "https://cdn.example.com/on-front.jpg",
    output_back_url: null,
    output_choice: "front",
    error: null,
    error_code: null,
    generation_note: null,
    background_preset: null,
    background_scene_id: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("buildOnModelCaptionHints", () => {
  it("returns note when present and allows missing metadata", () => {
    expect(buildOnModelCaptionHints([makeOnModel()])).toEqual({
      generationNote: undefined,
      selectedProducts: undefined,
    });

    expect(
      buildOnModelCaptionHints([
        makeOnModel({ generation_note: "minimalist office wear" }),
      ]),
    ).toEqual({
      generationNote: "minimalist office wear",
      selectedProducts: undefined,
    });
  });

  it("marks top and bottom from garment slot URLs", () => {
    expect(
      buildOnModelCaptionHints([
        makeOnModel({
          top_front_url: "https://cdn.example.com/top.jpg",
          bottom_front_url: "https://cdn.example.com/shorts.jpg",
        }),
      ]),
    ).toEqual({
      generationNote: undefined,
      selectedProducts: "top, bottom",
    });

    expect(
      buildOnModelCaptionHints([
        makeOnModel({
          top_front_url: "https://cdn.example.com/top.jpg",
        }),
      ]).selectedProducts,
    ).toBe("top");
  });
});

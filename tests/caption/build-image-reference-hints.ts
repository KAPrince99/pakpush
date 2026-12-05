import { describe, expect, it } from "vitest";
import { buildImageReferenceCaptionHints } from "@/services/captions/build-on-model-hints";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

function makeImageReference(
  overrides: Partial<ImageReferenceGeneration> = {},
): ImageReferenceGeneration {
  return {
    id: "ir-1",
    user_id: "user-1",
    project_id: null,
    reference_image_url: "https://cdn.example.com/ref.jpg",
    model_ref: null,
    model_source: null,
    model_image_url: null,
    top_front_url: null,
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    status: "completed",
    stage: "saving",
    output_url: "https://cdn.example.com/ir-out.jpg",
    error: null,
    error_code: null,
    generation_note: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("buildImageReferenceCaptionHints", () => {
  it("returns note when present and allows missing metadata", () => {
    expect(buildImageReferenceCaptionHints([makeImageReference()])).toEqual({
      generationNote: undefined,
      selectedProducts: undefined,
    });

    expect(
      buildImageReferenceCaptionHints([
        makeImageReference({ generation_note: "city evening look" }),
      ]),
    ).toEqual({
      generationNote: "city evening look",
      selectedProducts: undefined,
    });
  });

  it("marks top and bottom from garment slot URLs", () => {
    expect(
      buildImageReferenceCaptionHints([
        makeImageReference({
          top_front_url: "https://cdn.example.com/top.jpg",
          bottom_front_url: "https://cdn.example.com/shorts.jpg",
        }),
      ]),
    ).toEqual({
      generationNote: undefined,
      selectedProducts: "top, bottom",
    });

    expect(
      buildImageReferenceCaptionHints([
        makeImageReference({
          bottom_back_url: "https://cdn.example.com/bottom-back.jpg",
        }),
      ]).selectedProducts,
    ).toBe("bottom");
  });
});

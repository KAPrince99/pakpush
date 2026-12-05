import { describe, expect, it } from "vitest";
import {
  matchCaptionSourcesByImageUrls,
  UNSUPPORTED_CAPTION_IMAGE_MESSAGE,
} from "@/services/captions/match-caption-sources";
import { AppError } from "@/lib/errors";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";

function makeFlatLay(
  overrides: Partial<FlatLayGeneration> = {},
): FlatLayGeneration {
  return {
    id: "fl-1",
    user_id: "user-1",
    project_id: null,
    top_front_url: null,
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    status: "completed",
    stage: "saving",
    output_url: "https://cdn.example.com/flat.jpg",
    error: null,
    error_code: null,
    product_category: "bags",
    product_type: "tote",
    recommended_presentation: null,
    detection_confidence: 0.9,
    detection_json: null,
    output_mode: "single",
    product_image_urls: null,
    batch_id: null,
    generation_note: null,
    background_preset: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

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
    output_back_url: "https://cdn.example.com/on-back.jpg",
    output_choice: "front_and_back",
    error: null,
    error_code: null,
    generation_note: "office look",
    background_preset: null,
    background_scene_id: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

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
    top_front_url: "https://cdn.example.com/top.jpg",
    top_back_url: null,
    bottom_front_url: "https://cdn.example.com/bottom.jpg",
    bottom_back_url: null,
    status: "completed",
    stage: "saving",
    output_url: "https://cdn.example.com/ir-out.jpg",
    error: null,
    error_code: null,
    generation_note: "weekend brunch",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("matchCaptionSourcesByImageUrls", () => {
  it("matches Flat Lay by output_url", () => {
    const flat = makeFlatLay();
    const sources = matchCaptionSourcesByImageUrls({
      urls: [flat.output_url!],
      flatLay: [flat],
      onModel: [],
    });

    expect(sources).toHaveLength(1);
    expect(sources[0]?.kind).toBe("flat_lay");
  });

  it("matches On-Model front and back to the same generation", () => {
    const onModel = makeOnModel();
    const sources = matchCaptionSourcesByImageUrls({
      urls: [onModel.output_url!, onModel.output_back_url!],
      flatLay: [],
      onModel: [onModel],
    });

    expect(sources).toHaveLength(2);
    expect(sources.every((source) => source.kind === "on_model")).toBe(true);
    expect(
      sources.every(
        (source) =>
          source.kind === "on_model" && source.generation.id === onModel.id,
      ),
    ).toBe(true);
  });

  it("matches Image Reference by output_url", () => {
    const imageReference = makeImageReference();
    const sources = matchCaptionSourcesByImageUrls({
      urls: [imageReference.output_url!],
      flatLay: [],
      onModel: [],
      imageReference: [imageReference],
    });

    expect(sources).toHaveLength(1);
    expect(sources[0]?.kind).toBe("image_reference");
    expect(
      sources[0]?.kind === "image_reference" &&
        sources[0].generation.id === imageReference.id,
    ).toBe(true);
  });

  it("allows mixed Flat Lay and On-Model URLs", () => {
    const flat = makeFlatLay();
    const onModel = makeOnModel();
    const sources = matchCaptionSourcesByImageUrls({
      urls: [onModel.output_back_url!, flat.output_url!],
      flatLay: [flat],
      onModel: [onModel],
    });

    expect(sources.map((source) => source.kind)).toEqual([
      "on_model",
      "flat_lay",
    ]);
  });

  it("allows mixed Flat Lay and Image Reference URLs", () => {
    const flat = makeFlatLay();
    const imageReference = makeImageReference();
    const sources = matchCaptionSourcesByImageUrls({
      urls: [flat.output_url!, imageReference.output_url!],
      flatLay: [flat],
      onModel: [],
      imageReference: [imageReference],
    });

    expect(sources.map((source) => source.kind)).toEqual([
      "flat_lay",
      "image_reference",
    ]);
  });

  it("rejects unknown studio URLs", () => {
    expect(() =>
      matchCaptionSourcesByImageUrls({
        urls: ["https://cdn.example.com/unknown.jpg"],
        flatLay: [makeFlatLay()],
        onModel: [makeOnModel()],
        imageReference: [makeImageReference()],
      }),
    ).toThrow(AppError);

    try {
      matchCaptionSourcesByImageUrls({
        urls: ["https://cdn.example.com/unknown.jpg"],
        flatLay: [],
        onModel: [],
        imageReference: [],
      });
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).message).toBe(
        UNSUPPORTED_CAPTION_IMAGE_MESSAGE,
      );
    }
  });
});

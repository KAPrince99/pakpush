import { describe, expect, it } from "vitest";
import {
  buildOnModelPrompt,
  buildOnModelRequestFromGeneration,
  listOnModelImages,
} from "@/features/on-model/prompt";

const MODEL_URL = "https://example.com/model.jpg";
const TOP_FRONT_URL = "https://example.com/top-front.jpg";
const BOTTOM_FRONT_URL = "https://example.com/bottom-front.jpg";

describe("on-model prompt", () => {
  it("sends the model, top front, and bottom front", () => {
    const images = listOnModelImages({
      modelImageUrl: MODEL_URL,
      topFrontUrl: TOP_FRONT_URL,
      bottomFrontUrl: BOTTOM_FRONT_URL,
    });

    expect(images.map((image) => image.role)).toEqual([
      "model",
      "topFront",
      "bottomFront",
    ]);
  });

  it("ignores garment backs when building the request", () => {
    const request = buildOnModelRequestFromGeneration({
      model_image_url: MODEL_URL,
      top_front_url: TOP_FRONT_URL,
      top_back_url: "https://example.com/top-back.jpg",
      bottom_front_url: BOTTOM_FRONT_URL,
      bottom_back_url: "https://example.com/bottom-back.jpg",
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "model",
      "topFront",
      "bottomFront",
    ]);
    expect(request.prompt).toContain("full-body");
    expect(request.prompt).toContain("warm ivory-cream studio cyclorama");
    expect(request.prompt).toContain("square image with a 1:1 aspect ratio");
    expect(request.prompt).not.toContain("locked fashion reference");
  });

  it("asks for the garment color, pattern, and cut", () => {
    const prompt = buildOnModelPrompt({
      modelImageUrl: MODEL_URL,
      topFrontUrl: TOP_FRONT_URL,
      bottomFrontUrl: BOTTOM_FRONT_URL,
    });

    expect(prompt).toContain(
      "color, pattern, fabric, texture, neckline, sleeves, seams, cut",
    );
    expect(prompt).toContain(
      "color, pattern, fabric, texture, waistband, rise, seams",
    );
  });
});

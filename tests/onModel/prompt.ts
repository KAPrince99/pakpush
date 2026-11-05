import { describe, expect, it } from "vitest";
import {
  buildOnModelBackRequestFromGeneration,
  buildOnModelPrompt,
  buildOnModelRequestFromGeneration,
  listOnModelImages,
} from "@/lib/ai/on-model/prompts";

const MODEL_URL = "https://example.com/model.jpg";
const TOP_FRONT_URL = "https://example.com/top-front.jpg";
const TOP_BACK_URL = "https://example.com/top-back.jpg";
const BOTTOM_FRONT_URL = "https://example.com/bottom-front.jpg";
const BOTTOM_BACK_URL = "https://example.com/bottom-back.jpg";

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
    expect(request.prompt).toContain("4:5 aspect ratio (1024×1280)");
    expect(request.prompt).toContain("70 percent of the frame height");
    expect(request.prompt).toContain("breathing room on all sides");
    expect(request.prompt).toContain("full-body fashion photography composition");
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

  it("applies a generation note and background preset", () => {
    const prompt = buildOnModelPrompt(
      {
        modelImageUrl: MODEL_URL,
        topFrontUrl: TOP_FRONT_URL,
        bottomFrontUrl: BOTTOM_FRONT_URL,
      },
      {
        generationNote: "show more of the hem",
        backgroundPreset: "soft_black",
      },
    );

    expect(prompt).toContain("User notes");
    expect(prompt).toContain("show more of the hem");
    expect(prompt).toContain("soft near-black charcoal studio cyclorama");
    expect(prompt).not.toContain("warm ivory-cream studio cyclorama");
  });
});

describe("on-model back prompt", () => {
  const generation = {
    model_image_url: MODEL_URL,
    top_front_url: TOP_FRONT_URL,
    top_back_url: null as string | null,
    bottom_front_url: BOTTOM_FRONT_URL,
    bottom_back_url: null as string | null,
  };

  it("uses both back photos when they exist", () => {
    const request = buildOnModelBackRequestFromGeneration({
      ...generation,
      top_back_url: TOP_BACK_URL,
      bottom_back_url: BOTTOM_BACK_URL,
    });

    expect(request.images.map((image) => image.filename)).toEqual([
      "model.jpg",
      "top-back.jpg",
      "bottom-back.jpg",
    ]);
    expect(request.prompt).toContain("authoritative reference for the back of the top");
    expect(request.prompt).toContain(
      "authoritative reference for the back of the bottom",
    );
    expect(request.prompt).not.toContain("No back photo was provided");
  });

  it("keeps a top back and infers the bottom when only the top back exists", () => {
    const request = buildOnModelBackRequestFromGeneration({
      ...generation,
      top_back_url: TOP_BACK_URL,
    });

    expect(request.images.map((image) => image.filename)).toEqual([
      "model.jpg",
      "top-back.jpg",
      "bottom-front.jpg",
    ]);
    expect(request.prompt).toContain("authoritative reference for the back of the top");
    expect(request.prompt).toContain("The third image shows the front of the bottom");
  });

  it("keeps a bottom back and infers the top when only the bottom back exists", () => {
    const request = buildOnModelBackRequestFromGeneration({
      ...generation,
      bottom_back_url: BOTTOM_BACK_URL,
    });

    expect(request.images.map((image) => image.filename)).toEqual([
      "model.jpg",
      "top-front.jpg",
      "bottom-back.jpg",
    ]);
    expect(request.prompt).toContain("The second image shows the front of the top");
    expect(request.prompt).toContain(
      "authoritative reference for the back of the bottom",
    );
  });

  it("infers both garments from the fronts when no backs were uploaded", () => {
    const request = buildOnModelBackRequestFromGeneration(generation);

    expect(request.images.map((image) => image.filename)).toEqual([
      "model.jpg",
      "top-front.jpg",
      "bottom-front.jpg",
    ]);
    expect(request.prompt).toContain("No back photo was provided for this garment");
    expect(request.prompt).toContain("facing away from the camera");
    expect(request.prompt).toContain("flipping a front photograph horizontally");
    expect(request.prompt).toContain("warm ivory-cream");
    expect(request.prompt).toContain("4:5 aspect ratio (1024×1280)");
    expect(request.prompt).toContain("70 percent of the frame height");
    expect(request.prompt).toContain("full-body fashion photography composition");
    expect(request.prompt).toContain(
      "do not let the person stand near the top or bottom edges",
    );
  });
});

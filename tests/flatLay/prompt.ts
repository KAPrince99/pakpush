import { describe, expect, it } from "vitest";
import {
  buildFlatLayPrompt,
  buildFlatLayRequestFromGeneration,
  listFlatLayImages,
  toFlatLayPromptInput,
} from "@/features/flat-lay/prompt";

const TOP_FRONT_URL = "https://example.com/top-front.jpg";
const TOP_BACK_URL = "https://example.com/top-back.jpg";
const BOTTOM_FRONT_URL = "https://example.com/bottom-front.jpg";

describe("flat-lay prompt", () => {
  it("requires a top front", () => {
    expect(() =>
      toFlatLayPromptInput({
        top_front_url: null,
      }),
    ).toThrow("A top front is required.");
  });

  it("lists the top front first and optional extra garment photos", () => {
    const images = listFlatLayImages({
      topFrontUrl: TOP_FRONT_URL,
      topBackUrl: TOP_BACK_URL,
      bottomFrontUrl: BOTTOM_FRONT_URL,
    });

    expect(images.map((image) => image.role)).toEqual([
      "topFront",
      "topBack",
      "bottomFront",
    ]);
    expect(images[0]?.position).toBe("first");
  });

  it("builds the locked product flat-lay prompt", () => {
    const request = buildFlatLayRequestFromGeneration({
      top_front_url: TOP_FRONT_URL,
      top_back_url: TOP_BACK_URL,
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "topFront",
      "topBack",
    ]);
    expect(request.prompt).toContain("front-facing flat-lay product photograph");
    expect(request.prompt).toContain("Use the first image as the exact garment reference");
    expect(request.prompt).toContain(
      "If the reference includes a person, mannequin, hanger, or background",
    );
    expect(request.prompt).toContain("pure white studio background");
    expect(request.prompt).toContain("standard catalog flat-lay pose");
    expect(request.prompt).toContain(
      "Extend both sleeves symmetrically out to the sides",
    );
    expect(request.prompt).toContain(
      "Smooth the front body panel over the inner sleeve edges",
    );
    expect(request.prompt).toContain(
      "Keep every logo, brand mark, neck label, and garment text",
    );
    expect(request.prompt).toContain("medium product scale");
    expect(request.prompt).toContain("about 55 percent of the frame height");
    expect(request.prompt).toContain("Keep equal white margins on all four sides");
    expect(request.prompt).toContain(
      "The left and right margins must match each other",
    );
    expect(request.prompt).toContain("well straightened and pressed");
    expect(request.prompt).toContain(
      "Do not make the garment fill the frame or touch the edges",
    );
    expect(request.prompt).not.toContain("full-body");
    expect(request.prompt).not.toContain("warm ivory-cream");
  });

  it("keeps the prompt garment-only", () => {
    const prompt = buildFlatLayPrompt({ topFrontUrl: TOP_FRONT_URL });

    expect(prompt).toContain("Do not add a person, mannequin, hanger");
    expect(prompt).toContain(
      "or any text, logo, or watermark that is not already on the garment",
    );
    expect(prompt).toContain("Do not redesign, recolor, embellish, or invent");
  });
});

import { describe, expect, it } from "vitest";
import {
  buildImageReferencePrompt,
  buildImageReferenceRequest,
  buildImageReferenceRequestFromGeneration,
  listImageReferenceImages,
  toImageReferencePromptInput,
} from "@/lib/ai/image-reference/prompts";

const REFERENCE_URL = "https://example.com/reference.jpg";
const MODEL_URL = "https://example.com/model.jpg";
const TOP_FRONT_URL = "https://example.com/top-front.jpg";
const TOP_BACK_URL = "https://example.com/top-back.jpg";
const BOTTOM_FRONT_URL = "https://example.com/bottom-front.jpg";
const BOTTOM_BACK_URL = "https://example.com/bottom-back.jpg";

describe("image reference prompt", () => {
  it("orders images as reference, model, then confirmed garment views", () => {
    const images = listImageReferenceImages({
      referenceImageUrl: REFERENCE_URL,
      modelImageUrl: MODEL_URL,
      topFrontUrl: TOP_FRONT_URL,
      topBackUrl: TOP_BACK_URL,
      bottomFrontUrl: BOTTOM_FRONT_URL,
      bottomBackUrl: BOTTOM_BACK_URL,
    });

    expect(images.map((image) => image.role)).toEqual([
      "reference",
      "model",
      "topFront",
      "topBack",
      "bottomFront",
      "bottomBack",
    ]);
    expect(images.map((image) => image.position)).toEqual([
      "first",
      "second",
      "third",
      "fourth",
      "fifth",
      "sixth",
    ]);
  });

  it("omits the optional model and unused garment views", () => {
    const images = listImageReferenceImages({
      referenceImageUrl: REFERENCE_URL,
      topFrontUrl: TOP_FRONT_URL,
    });

    expect(images.map((image) => image.role)).toEqual(["reference", "topFront"]);
  });

  it("rejects a generation without a reference photo or a garment front", () => {
    expect(() =>
      toImageReferencePromptInput({
        reference_image_url: null,
        model_image_url: null,
        top_front_url: TOP_FRONT_URL,
        top_back_url: null,
        bottom_front_url: null,
        bottom_back_url: null,
      }),
    ).toThrow("A reference photo is required.");

    expect(() =>
      toImageReferencePromptInput({
        reference_image_url: REFERENCE_URL,
        model_image_url: null,
        top_front_url: null,
        top_back_url: null,
        bottom_front_url: null,
        bottom_back_url: null,
      }),
    ).toThrow("A confirmed top or bottom is required.");
  });

  it("requires the model complexion on face and hands when a model is present", () => {
    const prompt = buildImageReferencePrompt({
      referenceImageUrl: REFERENCE_URL,
      modelImageUrl: MODEL_URL,
      topFrontUrl: TOP_FRONT_URL,
    });

    expect(prompt).toContain("SKIN COLOR comes from the chosen model");
    expect(prompt).toContain("face, neck, ears, arms, and hands");
    expect(prompt).toContain(
      "if the chosen model is Black, the face and the hands must both be that Black skin",
    );
    expect(prompt).toContain("the second image’s identity");
    expect(prompt).not.toContain("Keep the person already in the first image");
  });

  it("keeps the reference person when no model is chosen", () => {
    const prompt = buildImageReferencePrompt({
      referenceImageUrl: REFERENCE_URL,
      bottomFrontUrl: BOTTOM_FRONT_URL,
    });

    expect(prompt).toContain("Keep the person already in the first image");
    expect(prompt).toContain("the complexion from the first image");
    expect(prompt).not.toContain("SKIN COLOR comes from the chosen model");
  });

  it("appends an optional generation note", () => {
    const prompt = buildImageReferencePrompt(
      {
        referenceImageUrl: REFERENCE_URL,
        bottomFrontUrl: BOTTOM_FRONT_URL,
      },
      { generationNote: "keep the jacket open" },
    );

    expect(prompt).toContain("User notes");
    expect(prompt).toContain("keep the jacket open");
  });

  it("builds a request from a completed generation row", () => {
    const request = buildImageReferenceRequestFromGeneration({
      reference_image_url: REFERENCE_URL,
      model_image_url: MODEL_URL,
      top_front_url: TOP_FRONT_URL,
      top_back_url: null,
      bottom_front_url: BOTTOM_FRONT_URL,
      bottom_back_url: BOTTOM_BACK_URL,
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "reference",
      "model",
      "topFront",
      "bottomFront",
      "bottomBack",
    ]);
    expect(request.prompt).toContain("The third image is the exact upper garment");
    expect(request.prompt).toContain("The fourth image is the exact lower garment");
    expect(request.prompt).toContain("The fifth image is the back of that same bottom");
  });
});

describe("image reference scenarios", () => {
  it("uses a custom model with both front and back garment images", () => {
    const request = buildImageReferenceRequest({
      referenceImageUrl: REFERENCE_URL,
      modelImageUrl: MODEL_URL,
      topFrontUrl: TOP_FRONT_URL,
      topBackUrl: TOP_BACK_URL,
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "reference",
      "model",
      "topFront",
      "topBack",
    ]);
    expect(request.prompt).toContain("The second image is the avatar identity only");
    expect(request.prompt).toContain("The third image is the exact upper garment");
    expect(request.prompt).toContain("The fourth image is the back of that same top");
    expect(request.prompt).toContain("print wrap");
    expect(request.prompt).toContain("Do not turn the camera to a back view");
    expect(request.prompt).toContain("Keep the first image’s lower garment");
  });

  it("uses no custom model, with a front garment image", () => {
    const request = buildImageReferenceRequest({
      referenceImageUrl: REFERENCE_URL,
      topFrontUrl: TOP_FRONT_URL,
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "reference",
      "topFront",
    ]);
    expect(request.prompt).toContain("Keep the person already in the first image");
    expect(request.prompt).toContain("The second image is the exact upper garment");
    expect(request.prompt).not.toContain("avatar identity");
    expect(request.prompt).not.toContain("the back of that same top");
    expect(request.prompt).toContain("Keep the first image’s lower garment");
  });

  it("replaces both the top and the bottom on a reference photo", () => {
    const request = buildImageReferenceRequest({
      referenceImageUrl: REFERENCE_URL,
      topFrontUrl: TOP_FRONT_URL,
      bottomFrontUrl: BOTTOM_FRONT_URL,
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "reference",
      "topFront",
      "bottomFront",
    ]);
    expect(request.prompt).toContain("The second image is the exact upper garment");
    expect(request.prompt).toContain("The third image is the exact lower garment");
    expect(request.prompt).not.toContain("Keep the first image’s upper garment");
    expect(request.prompt).not.toContain("Keep the first image’s lower garment");
    expect(request.prompt).toContain("the person already in the first image");
  });

  it("keeps a distinctive garment print and the reference photo’s visible hands", () => {
    const request = buildImageReferenceRequest({
      referenceImageUrl: REFERENCE_URL,
      topFrontUrl: "https://example.com/printed-top.jpg",
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "reference",
      "topFront",
    ]);
    expect(request.prompt).toContain("hand placement and finger positions");
    expect(request.prompt).toContain("same color, print, neckline, fabric, and cut");
    expect(request.prompt).toContain("Do not invent a similar top");
    expect(request.prompt).toContain("including hands and any other visible skin");
    expect(request.prompt).toContain("the complexion from the first image");
    expect(request.prompt).toContain("Keep the person already in the first image");
  });
});

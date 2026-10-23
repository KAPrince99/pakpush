import { describe, expect, it } from "vitest";
import {
  attachOutfitGenerationAssetsSchema,
  createOutfitGenerationActionInputSchema,
} from "@/schemas/outfit/outfit-generation.schema";
import { createImageFile } from "@/tests/outfitReference/helpers/fixtures";

const REFERENCE_URL = "https://example.com/reference.jpg";
const TOP_FRONT_URL = "https://example.com/top-front.jpg";

function issueMessages(error: { issues: { message: string }[] }) {
  return error.issues.map((issue) => issue.message);
}

describe("attachOutfitGenerationAssetsSchema", () => {
  it("requires a reference photo and a confirmed garment front", () => {
    const missingReference = attachOutfitGenerationAssetsSchema.safeParse({
      topFrontUrl: TOP_FRONT_URL,
    });
    const missingGarment = attachOutfitGenerationAssetsSchema.safeParse({
      referenceImageUrl: REFERENCE_URL,
    });

    expect(missingReference.success).toBe(false);
    expect(missingGarment.success).toBe(false);
    if (!missingGarment.success) {
      expect(issueMessages(missingGarment.error)).toContain(
        "A confirmed top or bottom is required.",
      );
    }
  });

  it("rejects a garment back without its front", () => {
    const topBack = attachOutfitGenerationAssetsSchema.safeParse({
      referenceImageUrl: REFERENCE_URL,
      bottomFrontUrl: "https://example.com/bottom-front.jpg",
      topBackUrl: "https://example.com/top-back.jpg",
    });
    const bottomBack = attachOutfitGenerationAssetsSchema.safeParse({
      referenceImageUrl: REFERENCE_URL,
      topFrontUrl: TOP_FRONT_URL,
      bottomBackUrl: "https://example.com/bottom-back.jpg",
    });

    expect(topBack.success).toBe(false);
    expect(bottomBack.success).toBe(false);
    if (!topBack.success) {
      expect(issueMessages(topBack.error)).toContain(
        "A top back requires a confirmed top front.",
      );
    }
    if (!bottomBack.success) {
      expect(issueMessages(bottomBack.error)).toContain(
        "A bottom back requires a confirmed bottom front.",
      );
    }
  });

  it("requires model source, ref, and image together", () => {
    const partial = attachOutfitGenerationAssetsSchema.safeParse({
      referenceImageUrl: REFERENCE_URL,
      topFrontUrl: TOP_FRONT_URL,
      modelSource: "preset",
      modelRef: "amani",
    });
    const complete = attachOutfitGenerationAssetsSchema.safeParse({
      referenceImageUrl: REFERENCE_URL,
      topFrontUrl: TOP_FRONT_URL,
      modelSource: "preset",
      modelRef: "amani",
      modelImageUrl: "/models/Amani.png",
    });

    expect(partial.success).toBe(false);
    expect(complete.success).toBe(true);
    if (!partial.success) {
      expect(issueMessages(partial.error)).toContain(
        "Model source, ref, and image are required together.",
      );
    }
  });
});

describe("createOutfitGenerationActionInputSchema", () => {
  it("accepts a reference photo, optional model skip, and a confirmed front", () => {
    const parsed = createOutfitGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "none",
      topFrontFile: createImageFile("top.jpg"),
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects a back without its front and a job with no garments", () => {
    const noGarment = createOutfitGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "none",
    });
    const backOnly = createOutfitGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "none",
      topBackFile: createImageFile("top-back.jpg"),
    });

    expect(noGarment.success).toBe(false);
    expect(backOnly.success).toBe(false);
    if (!noGarment.success) {
      expect(issueMessages(noGarment.error)).toContain(
        "A confirmed top or bottom is required.",
      );
    }
    if (!backOnly.success) {
      expect(issueMessages(backOnly.error)).toContain(
        "A top back requires a confirmed top front.",
      );
    }
  });

  it("requires the matching model field for preset and upload", () => {
    const preset = createOutfitGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "preset",
      topFrontFile: createImageFile("top.jpg"),
    });
    const upload = createOutfitGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "upload",
      topFrontFile: createImageFile("top.jpg"),
    });
    const presetReady = createOutfitGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "preset",
      modelRef: "iris",
      topFrontFile: createImageFile("top.jpg"),
    });
    const uploadReady = createOutfitGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "upload",
      modelFile: createImageFile("model.jpg"),
      bottomFrontFile: createImageFile("bottom.jpg"),
    });

    expect(preset.success).toBe(false);
    expect(upload.success).toBe(false);
    expect(presetReady.success).toBe(true);
    expect(uploadReady.success).toBe(true);
    if (!preset.success) {
      expect(issueMessages(preset.error)).toContain(
        "Select a model or skip the model step.",
      );
    }
    if (!upload.success) {
      expect(issueMessages(upload.error)).toContain(
        "Upload a model photo or skip the model step.",
      );
    }
  });
});

import { describe, expect, it } from "vitest";
import {
  attachImageReferenceGenerationAssetsSchema,
  createImageReferenceGenerationActionInputSchema,
} from "@/schemas/image-reference/image-reference-generation.schema";
import { createImageFile } from "@/tests/imageReference/helpers/fixtures";

const REFERENCE_URL = "https://example.com/reference.jpg";
const TOP_FRONT_URL = "https://example.com/top-front.jpg";

function issueMessages(error: { issues: { message: string }[] }) {
  return error.issues.map((issue) => issue.message);
}

describe("attachImageReferenceGenerationAssetsSchema", () => {
  it("requires a reference photo and a confirmed garment front", () => {
    const missingReference = attachImageReferenceGenerationAssetsSchema.safeParse({
      topFrontUrl: TOP_FRONT_URL,
    });
    const missingGarment = attachImageReferenceGenerationAssetsSchema.safeParse({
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
    const topBack = attachImageReferenceGenerationAssetsSchema.safeParse({
      referenceImageUrl: REFERENCE_URL,
      bottomFrontUrl: "https://example.com/bottom-front.jpg",
      topBackUrl: "https://example.com/top-back.jpg",
    });
    const bottomBack = attachImageReferenceGenerationAssetsSchema.safeParse({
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
    const partial = attachImageReferenceGenerationAssetsSchema.safeParse({
      referenceImageUrl: REFERENCE_URL,
      topFrontUrl: TOP_FRONT_URL,
      modelSource: "preset",
      modelRef: "amani",
    });
    const complete = attachImageReferenceGenerationAssetsSchema.safeParse({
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

describe("createImageReferenceGenerationActionInputSchema", () => {
  it("accepts a reference photo, optional model skip, and a confirmed front", () => {
    const parsed = createImageReferenceGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "none",
      topFrontFile: createImageFile("top.jpg"),
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects a back without its front and a job with no garments", () => {
    const noGarment = createImageReferenceGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "none",
    });
    const backOnly = createImageReferenceGenerationActionInputSchema.safeParse({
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
    const preset = createImageReferenceGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "preset",
      topFrontFile: createImageFile("top.jpg"),
    });
    const upload = createImageReferenceGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "upload",
      topFrontFile: createImageFile("top.jpg"),
    });
    const presetReady = createImageReferenceGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "preset",
      modelRef: "iris",
      topFrontFile: createImageFile("top.jpg"),
    });
    const uploadReady = createImageReferenceGenerationActionInputSchema.safeParse({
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

  it("defaults the project name and accepts an existing project id", () => {
    const unnamed = createImageReferenceGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "none",
      topFrontFile: createImageFile("top.jpg"),
    });
    const named = createImageReferenceGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "none",
      topFrontFile: createImageFile("top.jpg"),
      projectName: "  Look 1  ",
      projectId: "823bc8cc-d878-43ec-8b1f-d7c137f9a856",
    });
    const badId = createImageReferenceGenerationActionInputSchema.safeParse({
      referenceFile: createImageFile("reference.jpg"),
      modelSource: "none",
      topFrontFile: createImageFile("top.jpg"),
      projectId: "not-a-uuid",
    });

    expect(unnamed.success).toBe(true);
    if (unnamed.success) {
      expect(unnamed.data.projectName).toBe("Project Name");
      expect(unnamed.data.projectId).toBeUndefined();
    }
    expect(named.success).toBe(true);
    if (named.success) {
      expect(named.data.projectName).toBe("Look 1");
      expect(named.data.projectId).toBe(
        "823bc8cc-d878-43ec-8b1f-d7c137f9a856",
      );
    }
    expect(badId.success).toBe(false);
  });
});

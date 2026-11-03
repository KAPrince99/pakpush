import { describe, expect, it } from "vitest";
import {
  FLAT_LAY_GENERATION_ERROR_CODES,
  FLAT_LAY_GENERATION_STAGES,
  formatFlatLayDetectedProductLabel,
} from "@/features/flat-lay/constants";
import {
  attachFlatLayGenerationAssetsSchema,
  createFlatLayGenerationActionInputSchema,
  setFlatLayGenerationStageSchema,
} from "@/schemas/flat-lay/flat-lay-generation.schema";
import { createImageFile } from "@/tests/imageReference/helpers/fixtures";

const TOP_FRONT_URL = "https://example.com/top-front.jpg";

function issueMessages(error: { issues: { message: string }[] }) {
  return error.issues.map((issue) => issue.message);
}

describe("attachFlatLayGenerationAssetsSchema", () => {
  it("requires a top front url", () => {
    const missing = attachFlatLayGenerationAssetsSchema.safeParse({});

    expect(missing.success).toBe(false);
  });

  it("accepts a top front alone", () => {
    const result = attachFlatLayGenerationAssetsSchema.safeParse({
      topFrontUrl: TOP_FRONT_URL,
    });

    expect(result.success).toBe(true);
  });

  it("rejects a garment back without its front", () => {
    const topBack = attachFlatLayGenerationAssetsSchema.safeParse({
      topFrontUrl: TOP_FRONT_URL,
      bottomBackUrl: "https://example.com/bottom-back.jpg",
    });

    expect(topBack.success).toBe(false);
    if (!topBack.success) {
      expect(issueMessages(topBack.error)).toContain(
        "A bottom back requires a bottom front.",
      );
    }
  });
});

describe("createFlatLayGenerationActionInputSchema", () => {
  it("requires a product image file", () => {
    const missing = createFlatLayGenerationActionInputSchema.safeParse({});

    expect(missing.success).toBe(false);
  });

  it("accepts a product image alone", () => {
    const result = createFlatLayGenerationActionInputSchema.safeParse({
      topFrontFile: createImageFile("product.jpg"),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.projectName).toBe("Project Name");
    }
  });
});

describe("flat-lay V2 stages and errors", () => {
  it("includes detecting in the stage list", () => {
    expect(FLAT_LAY_GENERATION_STAGES).toEqual([
      "preparing",
      "detecting",
      "generating",
      "saving",
    ]);
    expect(
      setFlatLayGenerationStageSchema.safeParse({
        status: "processing",
        stage: "detecting",
      }).success,
    ).toBe(true);
  });

  it("includes detection in the error codes", () => {
    expect(FLAT_LAY_GENERATION_ERROR_CODES).toContain("detection");
  });

  it("formats a detection banner label", () => {
    expect(formatFlatLayDetectedProductLabel("clothing", "dry jeans")).toBe(
      "Clothing · dry jeans",
    );
    expect(formatFlatLayDetectedProductLabel("shoes", "leather sneaker")).toBe(
      "Shoes · leather sneaker",
    );
    expect(formatFlatLayDetectedProductLabel("other", "gift item")).toBe(
      "gift item",
    );
    expect(formatFlatLayDetectedProductLabel(null, null)).toBeNull();
  });
});

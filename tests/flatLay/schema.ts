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

const PRODUCT_URL = "https://example.com/product.jpg";
const PRODUCT_URL_2 = "https://example.com/product-2.jpg";
const BATCH_ID = "b23bc8cc-d878-43ec-8b1f-d7c137f9a856";

function issueMessages(error: { issues: { message: string }[] }) {
  return error.issues.map((issue) => issue.message);
}

describe("attachFlatLayGenerationAssetsSchema", () => {
  it("requires product image urls", () => {
    expect(attachFlatLayGenerationAssetsSchema.safeParse({}).success).toBe(
      false,
    );
  });

  it("accepts one product url as single", () => {
    const result = attachFlatLayGenerationAssetsSchema.safeParse({
      productImageUrls: [PRODUCT_URL],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.outputMode).toBe("single");
    }
  });

  it("accepts a separate sibling with one url and batch id", () => {
    const result = attachFlatLayGenerationAssetsSchema.safeParse({
      productImageUrls: [PRODUCT_URL],
      outputMode: "separate",
      batchId: BATCH_ID,
    });

    expect(result.success).toBe(true);
  });

  it("rejects separate sibling without batch id", () => {
    const result = attachFlatLayGenerationAssetsSchema.safeParse({
      productImageUrls: [PRODUCT_URL],
      outputMode: "separate",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(issueMessages(result.error)).toContain(
        "Separate Flat Lay jobs need a batch id.",
      );
    }
  });

  it("rejects combined with only one url", () => {
    const result = attachFlatLayGenerationAssetsSchema.safeParse({
      productImageUrls: [PRODUCT_URL],
      outputMode: "combined",
    });

    expect(result.success).toBe(false);
  });

  it("accepts combined with multiple urls", () => {
    const result = attachFlatLayGenerationAssetsSchema.safeParse({
      productImageUrls: [PRODUCT_URL, PRODUCT_URL_2],
      outputMode: "combined",
    });

    expect(result.success).toBe(true);
  });
});

describe("createFlatLayGenerationActionInputSchema", () => {
  it("requires at least one product file", () => {
    expect(createFlatLayGenerationActionInputSchema.safeParse({}).success).toBe(
      false,
    );
  });

  it("accepts one product file as single", () => {
    const result = createFlatLayGenerationActionInputSchema.safeParse({
      productFiles: [createImageFile("product.jpg")],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.outputMode).toBe("single");
    }
  });

  it("rejects single outputMode for multiple files", () => {
    const result = createFlatLayGenerationActionInputSchema.safeParse({
      productFiles: [createImageFile("a.jpg"), createImageFile("b.jpg")],
      outputMode: "single",
    });

    expect(result.success).toBe(false);
  });

  it("accepts combined for multiple files without a client batch id", () => {
    const result = createFlatLayGenerationActionInputSchema.safeParse({
      productFiles: [createImageFile("a.jpg"), createImageFile("b.jpg")],
      outputMode: "combined",
    });

    expect(result.success).toBe(true);
  });

  it("accepts separate for multiple files without a client batch id", () => {
    const result = createFlatLayGenerationActionInputSchema.safeParse({
      productFiles: [createImageFile("a.jpg"), createImageFile("b.jpg")],
      outputMode: "separate",
    });

    expect(result.success).toBe(true);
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

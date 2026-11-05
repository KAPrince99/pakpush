import { beforeEach, describe, expect, it, vi } from "vitest";

const parseMock = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));

vi.mock("@/lib/env/server", () => ({
  serverEnv: { OPENAI_API_KEY: "test-key" },
}));

vi.mock("openai/helpers/zod", () => ({
  zodResponseFormat: vi.fn((schema: unknown) => schema),
}));

vi.mock("openai", () => ({
  default: class {
    chat = {
      completions: {
        parse: parseMock,
      },
    };
  },
}));

import {
  detectFlatLayProduct,
  normalizeFlatLayProductDetection,
} from "@/lib/ai/flat-lay/detect-product";
import {
  FALLBACK_FLAT_LAY_PRODUCT_DETECTION,
  detectFlatLayProductsActionInputSchema,
  flatLayMultiProductDetectionSchema,
  flatLayProductDetectionSchema,
} from "@/schemas/flat-lay/product-detection.schema";

describe("flatLayProductDetectionSchema", () => {
  it("requires a clothing subtype for clothing", () => {
    const missing = flatLayProductDetectionSchema.safeParse({
      category: "clothing",
      productType: "shirt",
      recommendedPresentation: "flat lay",
      confidence: 0.9,
    });

    expect(missing.success).toBe(false);
  });

  it("rejects a clothing subtype on non-clothing", () => {
    const result = flatLayProductDetectionSchema.safeParse({
      category: "shoes",
      clothingSubtype: "tops",
      productType: "sneaker",
      recommendedPresentation: "three-quarter angle",
      confidence: 0.9,
    });

    expect(result.success).toBe(false);
  });

  it("accepts clothing with a subtype", () => {
    const result = flatLayProductDetectionSchema.safeParse({
      category: "clothing",
      clothingSubtype: "tops",
      productType: "short-sleeve shirt",
      recommendedPresentation: "neatly arranged flat lay",
      confidence: 0.88,
    });

    expect(result.success).toBe(true);
  });
});

describe("flatLayMultiProductDetectionSchema", () => {
  const shirt = {
    category: "clothing" as const,
    clothingSubtype: "tops" as const,
    productType: "shirt",
    recommendedPresentation: "flat lay",
    confidence: 0.9,
    imageIndex: 0,
  };
  const trousers = {
    category: "clothing" as const,
    clothingSubtype: "bottoms" as const,
    productType: "trousers",
    recommendedPresentation: "flat lay",
    confidence: 0.9,
    imageIndex: 1,
  };

  it("accepts contiguous multi-product detections", () => {
    const result = flatLayMultiProductDetectionSchema.safeParse({
      products: [shirt, trousers],
      compositionType: "outfit",
    });

    expect(result.success).toBe(true);
  });

  it("rejects duplicate image indexes", () => {
    const result = flatLayMultiProductDetectionSchema.safeParse({
      products: [shirt, { ...trousers, imageIndex: 0 }],
      compositionType: "outfit",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a single product payload", () => {
    const result = flatLayMultiProductDetectionSchema.safeParse({
      products: [shirt],
      compositionType: "outfit",
    });

    expect(result.success).toBe(false);
  });
});

describe("detectFlatLayProductsActionInputSchema", () => {
  it("requires two to four image urls", () => {
    expect(
      detectFlatLayProductsActionInputSchema.safeParse({
        imageUrls: ["https://cdn.example.com/a.jpg"],
      }).success,
    ).toBe(false);

    expect(
      detectFlatLayProductsActionInputSchema.safeParse({
        imageUrls: [
          "https://cdn.example.com/a.jpg",
          "https://cdn.example.com/b.jpg",
        ],
      }).success,
    ).toBe(true);
  });
});

describe("normalizeFlatLayProductDetection", () => {
  it("falls back to other when confidence is below the floor", () => {
    const result = normalizeFlatLayProductDetection({
      category: "shoes",
      productType: "maybe a boot",
      recommendedPresentation: "side view",
      confidence: 0.4,
    });

    expect(result.category).toBe("other");
    expect(result.productType).toBe("maybe a boot");
    expect(result.confidence).toBe(0.4);
    expect(result.recommendedPresentation).toBe(
      FALLBACK_FLAT_LAY_PRODUCT_DETECTION.recommendedPresentation,
    );
  });

  it("defaults missing clothing subtype to other_clothing", () => {
    const result = normalizeFlatLayProductDetection({
      category: "clothing",
      productType: "garment",
      recommendedPresentation: "flat lay",
      confidence: 0.8,
    });

    expect(result).toEqual({
      category: "clothing",
      clothingSubtype: "other_clothing",
      productType: "garment",
      recommendedPresentation: "flat lay",
      confidence: 0.8,
    });
  });

  it("strips clothing subtype from non-clothing detections", () => {
    const result = normalizeFlatLayProductDetection({
      category: "bags",
      clothingSubtype: "tops",
      productType: "tote",
      recommendedPresentation: "upright three-quarter",
      confidence: 0.91,
    });

    expect(result).toEqual({
      category: "bags",
      productType: "tote",
      recommendedPresentation: "upright three-quarter",
      confidence: 0.91,
    });
  });
});

describe("detectFlatLayProduct", () => {
  beforeEach(() => {
    parseMock.mockReset();
  });

  it("returns the normalized parse when OpenAI succeeds", async () => {
    parseMock.mockResolvedValue({
      choices: [
        {
          message: {
            parsed: {
              category: "clothing",
              clothingSubtype: "bottoms",
              productType: "chino shorts",
              recommendedPresentation: "waistband square, legs parallel",
              confidence: 0.93,
            },
          },
        },
      ],
    });

    const result = await detectFlatLayProduct(
      "https://cdn.example.com/shorts.jpg",
    );

    expect(result).toEqual({
      category: "clothing",
      clothingSubtype: "bottoms",
      productType: "chino shorts",
      recommendedPresentation: "waistband square, legs parallel",
      confidence: 0.93,
    });
    expect(parseMock).toHaveBeenCalledTimes(1);
  });

  it("returns the fallback when OpenAI refuses or returns nothing", async () => {
    parseMock.mockResolvedValue({
      choices: [{ message: { refusal: "nope", parsed: null } }],
    });

    await expect(
      detectFlatLayProduct("https://cdn.example.com/thing.jpg"),
    ).resolves.toEqual(FALLBACK_FLAT_LAY_PRODUCT_DETECTION);
  });

  it("returns the fallback when OpenAI throws", async () => {
    parseMock.mockRejectedValue(new Error("network down"));

    await expect(
      detectFlatLayProduct("https://cdn.example.com/thing.jpg"),
    ).resolves.toEqual(FALLBACK_FLAT_LAY_PRODUCT_DETECTION);
  });
});

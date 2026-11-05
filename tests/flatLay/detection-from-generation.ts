import { describe, expect, it } from "vitest";
import {
  detectionSliceFromMulti,
  hasSavedFlatLayDetection,
  parseFlatLayMultiProductDetection,
  primaryDetectionFromMulti,
} from "@/lib/ai/flat-lay/detection-from-generation";
import type { FlatLayMultiProductDetection } from "@/schemas/flat-lay/product-detection.schema";

const multi: FlatLayMultiProductDetection = {
  compositionType: "outfit",
  products: [
    {
      category: "clothing",
      clothingSubtype: "tops",
      productType: "shirt",
      recommendedPresentation: "flat lay",
      confidence: 0.9,
      imageIndex: 0,
    },
    {
      category: "clothing",
      clothingSubtype: "bottoms",
      productType: "trousers",
      recommendedPresentation: "flat lay",
      confidence: 0.88,
      imageIndex: 1,
    },
  ],
};

describe("parseFlatLayMultiProductDetection", () => {
  it("returns null when products are missing", () => {
    expect(parseFlatLayMultiProductDetection({ clothingSubtype: "tops" })).toBeNull();
  });

  it("parses a valid multi payload", () => {
    expect(
      parseFlatLayMultiProductDetection({
        products: multi.products,
        compositionType: multi.compositionType,
      }),
    ).toEqual(multi);
  });
});

describe("hasSavedFlatLayDetection", () => {
  it("is true for a valid multi detection_json", () => {
    expect(
      hasSavedFlatLayDetection({
        detection_json: {
          products: multi.products,
          compositionType: multi.compositionType,
        },
      }),
    ).toBe(true);
  });

  it("is true for a saved single-product detection", () => {
    expect(
      hasSavedFlatLayDetection({
        product_category: "shoes",
        product_type: "sneaker",
        recommended_presentation: "three-quarter",
        detection_confidence: 0.9,
        detection_json: {},
      }),
    ).toBe(true);
  });

  it("is false when nothing usable is saved", () => {
    expect(
      hasSavedFlatLayDetection({
        product_category: null,
        detection_json: null,
      }),
    ).toBe(false);
  });
});

describe("primaryDetectionFromMulti", () => {
  it("returns the first product without imageIndex", () => {
    expect(primaryDetectionFromMulti(multi)).toEqual({
      category: "clothing",
      clothingSubtype: "tops",
      productType: "shirt",
      recommendedPresentation: "flat lay",
      confidence: 0.9,
    });
  });
});

describe("detectionSliceFromMulti", () => {
  it("returns the product for a given image index", () => {
    expect(detectionSliceFromMulti(multi, 1)).toEqual({
      category: "clothing",
      clothingSubtype: "bottoms",
      productType: "trousers",
      recommendedPresentation: "flat lay",
      confidence: 0.88,
    });
  });
});

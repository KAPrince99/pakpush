import { describe, expect, it } from "vitest";
import {
  buildFlatLayPrompt,
  buildFlatLayRequestFromGeneration,
  detectionFromGeneration,
  listFlatLayImages,
  toFlatLayPromptInput,
} from "@/features/flat-lay/prompt";
import type { FlatLayProductDetection } from "@/schemas/flat-lay/product-detection.schema";

const TOP_FRONT_URL = "https://example.com/top-front.jpg";
const TOP_BACK_URL = "https://example.com/top-back.jpg";
const BOTTOM_FRONT_URL = "https://example.com/bottom-front.jpg";

const topsDetection: FlatLayProductDetection = {
  category: "clothing",
  clothingSubtype: "tops",
  productType: "short-sleeve shirt",
  recommendedPresentation: "neatly arranged flat lay",
  confidence: 0.9,
};

const bottomsDetection: FlatLayProductDetection = {
  category: "clothing",
  clothingSubtype: "bottoms",
  productType: "chino shorts",
  recommendedPresentation: "waistband square, legs parallel",
  confidence: 0.9,
};

const shoesDetection: FlatLayProductDetection = {
  category: "shoes",
  productType: "leather sneaker",
  recommendedPresentation: "slight three-quarter view",
  confidence: 0.9,
};

describe("flat-lay prompt", () => {
  it("requires a product image", () => {
    expect(() =>
      toFlatLayPromptInput({
        top_front_url: null,
      }),
    ).toThrow("A product image is required.");
  });

  it("lists the product image first and optional extra photos", () => {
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

  it("keeps the V1 tops flat-lay philosophy for clothing tops", () => {
    const prompt = buildFlatLayPrompt(topsDetection);

    expect(prompt).toContain("short-sleeve shirt");
    expect(prompt).toContain("4:5 aspect ratio (1024×1280)");
    expect(prompt).toContain("Use the first image as the exact product reference");
    expect(prompt).toContain(
      "If the reference includes a person, mannequin, hanger, props, packaging clutter, or a busy background",
    );
    expect(prompt).toContain("pure white studio background");
    expect(prompt).toContain("standard catalog flat-lay pose");
    expect(prompt).toContain(
      "Extend both sleeves symmetrically out to the sides",
    );
    expect(prompt).toContain(
      "Smooth the front body panel over the inner sleeve edges",
    );
    expect(prompt).toContain("about 55 percent of the frame height");
    expect(prompt).toContain("Keep equal white margins on all four sides");
    expect(prompt).toContain("well straightened and pressed");
    expect(prompt).toContain(
      "Do not make the garment fill the frame or touch the edges",
    );
    expect(prompt).not.toContain("full-body");
    expect(prompt).not.toContain("warm ivory-cream");
  });

  it("uses bottoms presentation without sleeve language", () => {
    const prompt = buildFlatLayPrompt(bottomsDetection);

    expect(prompt).toContain("waistband square and level");
    expect(prompt).toContain("both legs parallel");
    expect(prompt).not.toContain(
      "Extend both sleeves symmetrically out to the sides",
    );
    expect(prompt).toContain("4:5 aspect ratio (1024×1280)");
  });

  it("uses non-clothing packs without apparel pose rules", () => {
    const prompt = buildFlatLayPrompt(shoesDetection);

    expect(prompt).toContain("footwear");
    expect(prompt).toContain("leather sneaker");
    expect(prompt).not.toContain("sleeves");
    expect(prompt).not.toContain("waistband");
    expect(prompt).toContain("pure white studio background");
  });

  it.each([
    ["bags", "handbag", "handles, straps"],
    ["jewelry", "gold necklace", "chain links"],
    ["electronics", "headphones", "ports, buttons"],
    ["cosmetics", "perfume bottle", "label typography"],
    ["homeware", "ceramic vase", "homeware item"],
    ["plants", "potted fern", "plant and its pot"],
    ["accessories", "leather belt", "accessory"],
    ["other", "gift item", "professional e-commerce photograph"],
  ] as const)(
    "includes a %s presentation pack",
    (category, productType, phrase) => {
      const prompt = buildFlatLayPrompt({
        category,
        productType,
        recommendedPresentation: "catalog angle",
        confidence: 0.9,
      });

      expect(prompt).toContain(productType);
      expect(prompt).toContain(phrase);
      expect(prompt).toContain("4:5 aspect ratio (1024×1280)");
      expect(prompt).not.toContain(
        "Extend both sleeves symmetrically out to the sides",
      );
    },
  );

  it("builds a request from generation detection metadata", () => {
    const request = buildFlatLayRequestFromGeneration({
      top_front_url: TOP_FRONT_URL,
      top_back_url: TOP_BACK_URL,
      product_category: "clothing",
      product_type: "oxford shirt",
      recommended_presentation: "flat lay",
      detection_confidence: 0.95,
      detection_json: { clothingSubtype: "tops" },
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "topFront",
      "topBack",
    ]);
    expect(request.prompt).toContain("oxford shirt");
    expect(request.prompt).toContain(
      "Extend both sleeves symmetrically out to the sides",
    );
  });

  it("falls back to other when generation has no category", () => {
    expect(detectionFromGeneration({})).toMatchObject({
      category: "other",
      productType: "product",
    });
  });

  it("keeps the prompt product-only", () => {
    const prompt = buildFlatLayPrompt(topsDetection);

    expect(prompt).toContain("Do not add a person, mannequin, hanger, props");
    expect(prompt).toContain(
      "or any text, logo, or watermark that is not already on the product",
    );
    expect(prompt).toContain("Do not redesign, recolor, embellish, simplify, or invent");
  });
});

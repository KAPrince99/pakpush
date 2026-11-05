import { describe, expect, it } from "vitest";
import {
  buildCombinedFlatLayPrompt,
  buildFlatLayPrompt,
  buildFlatLayRequestFromGeneration,
  detectionFromGeneration,
  listFlatLayImages,
  listFlatLayProductImages,
  toFlatLayPromptInput,
} from "@/lib/ai/flat-lay/prompts";
import type {
  FlatLayDetectedProduct,
  FlatLayProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";

const TOP_FRONT_URL = "https://example.com/top-front.jpg";
const TOP_BACK_URL = "https://example.com/top-back.jpg";
const BOTTOM_FRONT_URL = "https://example.com/bottom-front.jpg";
const SHOES_URL = "https://example.com/shoes.jpg";

const shirtProduct: FlatLayDetectedProduct = {
  category: "clothing",
  clothingSubtype: "tops",
  productType: "linen shirt",
  recommendedPresentation: "flat lay",
  confidence: 0.9,
  imageIndex: 0,
};

const trousersProduct: FlatLayDetectedProduct = {
  category: "clothing",
  clothingSubtype: "bottoms",
  productType: "tailored trousers",
  recommendedPresentation: "flat lay",
  confidence: 0.88,
  imageIndex: 1,
};

const shoesProduct: FlatLayDetectedProduct = {
  category: "shoes",
  productType: "leather sneaker",
  recommendedPresentation: "three-quarter",
  confidence: 0.91,
  imageIndex: 1,
};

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
    expect(prompt).toContain("smooth polished finish");
    expect(prompt).toContain(
      "clean, smooth, polished premium catalog presentation",
    );
    expect(prompt).toContain(
      "Do not make the garment fill the frame or touch the edges",
    );
    expect(prompt).not.toContain("full-body");
    expect(prompt).not.toContain("warm ivory-cream");
  });

  it("uses bottoms presentation with shared clothing polish and without sleeve language", () => {
    const prompt = buildFlatLayPrompt(bottomsDetection);

    expect(prompt).toContain("standard catalog flat-lay pose");
    expect(prompt).toContain("well straightened and pressed");
    expect(prompt).toContain("smooth polished finish");
    expect(prompt).toContain("waistband square and level");
    expect(prompt).toContain("both legs parallel");
    expect(prompt).not.toContain(
      "Extend both sleeves symmetrically out to the sides",
    );
    expect(prompt).toContain("4:5 aspect ratio (1024×1280)");
  });

  it("uses non-clothing packs with polish and without apparel pose rules", () => {
    const prompt = buildFlatLayPrompt(shoesDetection);

    expect(prompt).toContain("footwear");
    expect(prompt).toContain("leather sneaker");
    expect(prompt).toContain("clean, smooth, polished premium catalog presentation");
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

  it("lists ordered product urls with product roles", () => {
    const images = listFlatLayProductImages([
      TOP_FRONT_URL,
      BOTTOM_FRONT_URL,
      SHOES_URL,
    ]);

    expect(images.map((image) => image.role)).toEqual([
      "product1",
      "product2",
      "product3",
    ]);
    expect(images.map((image) => image.position)).toEqual([
      "first",
      "second",
      "third",
    ]);
    expect(images.map((image) => image.url)).toEqual([
      TOP_FRONT_URL,
      BOTTOM_FRONT_URL,
      SHOES_URL,
    ]);
  });

  it("builds an outfit combined prompt naming each garment", () => {
    const prompt = buildCombinedFlatLayPrompt(
      [shirtProduct, trousersProduct],
      "outfit",
    );

    expect(prompt).toContain("first image is the exact reference for the linen shirt");
    expect(prompt).toContain(
      "second image is the exact reference for the tailored trousers",
    );
    expect(prompt).toContain("coordinated editorial flat-lay composition");
    expect(prompt).toContain("complete outfit");
    expect(prompt).toContain("clean, smooth, polished, and catalog-attractive");
    expect(prompt).toContain("4:5 aspect ratio (1024×1280)");
    expect(prompt).toContain("Show every uploaded product fully in frame");
    expect(prompt).not.toContain("Do not force an outfit story");
  });

  it("builds a multi_product combined prompt without outfit language", () => {
    const prompt = buildCombinedFlatLayPrompt(
      [shirtProduct, { ...shoesProduct, imageIndex: 1 }],
      "multi_product",
    );

    expect(prompt).toContain("multi-product catalog composition");
    expect(prompt).toContain("Do not force an outfit story");
    expect(prompt).not.toContain("complete outfit");
    expect(prompt).toContain("leather sneaker");
  });

  it("branches combined requests from generation output_mode", () => {
    const request = buildFlatLayRequestFromGeneration({
      top_front_url: TOP_FRONT_URL,
      bottom_front_url: BOTTOM_FRONT_URL,
      product_image_urls: [TOP_FRONT_URL, BOTTOM_FRONT_URL],
      output_mode: "combined",
      product_category: "clothing",
      product_type: "linen shirt",
      recommended_presentation: "flat lay",
      detection_confidence: 0.9,
      detection_json: {
        clothingSubtype: "tops",
        compositionType: "outfit",
        products: [shirtProduct, trousersProduct],
      },
    });

    expect(request.images.map((image) => image.role)).toEqual([
      "product1",
      "product2",
    ]);
    expect(request.prompt).toContain("coordinated editorial flat-lay composition");
    expect(request.prompt).toContain("linen shirt");
    expect(request.prompt).toContain("tailored trousers");
  });

  it("keeps single path when output_mode is not combined", () => {
    const request = buildFlatLayRequestFromGeneration({
      top_front_url: TOP_FRONT_URL,
      product_image_urls: [TOP_FRONT_URL],
      output_mode: "single",
      product_category: "clothing",
      product_type: "oxford shirt",
      recommended_presentation: "flat lay",
      detection_confidence: 0.95,
      detection_json: { clothingSubtype: "tops" },
    });

    expect(request.images.map((image) => image.role)).toEqual(["topFront"]);
    expect(request.prompt).toContain(
      "Extend both sleeves symmetrically out to the sides",
    );
  });

  it("applies a generation note and background preset", () => {
    const prompt = buildFlatLayPrompt(topsDetection, {
      generationNote: "keep the collar crisp",
      backgroundPreset: "soft_grey",
    });

    expect(prompt).toContain("User notes");
    expect(prompt).toContain("keep the collar crisp");
    expect(prompt).toContain("soft light grey studio background");
    expect(prompt).not.toContain("pure white studio background");
  });
});

import { describe, expect, it } from "vitest";
import { buildFlatLayCaptionHints } from "@/services/captions/build-flat-lay-hints";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

function makeGeneration(
  overrides: Partial<FlatLayGeneration> = {},
): FlatLayGeneration {
  return {
    id: "gen-1",
    user_id: "user-1",
    project_id: null,
    top_front_url: null,
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    status: "completed",
    stage: "saving",
    output_url: "https://cdn.example.com/out.jpg",
    error: null,
    error_code: null,
    product_category: null,
    product_type: null,
    recommended_presentation: null,
    detection_confidence: null,
    detection_json: null,
    output_mode: "single",
    product_image_urls: null,
    batch_id: null,
    generation_note: null,
    background_preset: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("buildFlatLayCaptionHints", () => {
  it("prefers clothingSubtype over clothing category", () => {
    const hints = buildFlatLayCaptionHints([
      makeGeneration({
        product_category: "clothing",
        product_type: "linen shirt",
        detection_json: { clothingSubtype: "tops" },
        generation_note: "office wear",
      }),
    ]);

    expect(hints.productKind).toBe("tops");
    expect(hints.productType).toBe("linen shirt");
    expect(hints.generationNote).toBe("office wear");
  });

  it("uses product category for non-clothing and omits subtype", () => {
    const hints = buildFlatLayCaptionHints([
      makeGeneration({
        product_category: "bags",
        product_type: "crossbody bag",
        detection_json: { clothingSubtype: "tops" },
      }),
    ]);

    expect(hints.productKind).toBe("bags");
    expect(hints.productType).toBe("crossbody bag");
  });

  it("allows missing metadata", () => {
    expect(buildFlatLayCaptionHints([makeGeneration()])).toEqual({
      productKind: undefined,
      productType: undefined,
      generationNote: undefined,
      multiProductFacts: undefined,
    });
  });

  it("summarizes multi-product detection facts", () => {
    const hints = buildFlatLayCaptionHints([
      makeGeneration({
        detection_json: {
          compositionType: "outfit",
          products: [
            {
              imageIndex: 0,
              category: "clothing",
              clothingSubtype: "tops",
              productType: "shirt",
              recommendedPresentation: "Centered on white",
              confidence: 0.9,
            },
            {
              imageIndex: 1,
              category: "clothing",
              clothingSubtype: "bottoms",
              productType: "trousers",
              recommendedPresentation: "Centered on white",
              confidence: 0.9,
            },
          ],
        },
      }),
    ]);

    expect(hints.productKind).toBe("tops");
    expect(hints.productType).toBe("shirt, trousers");
    expect(hints.multiProductFacts).toContain("shirt (tops)");
    expect(hints.multiProductFacts).toContain("composition: outfit");
  });
});

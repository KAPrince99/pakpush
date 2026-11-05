import { describe, expect, it } from "vitest";
import {
  resolveFlatLayOutputMode,
  toFlatLayGenerationView,
} from "@/services/flat-lay-generations/flat-lay-generation-view";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

const TOP_FRONT_URL = "https://example.com/top-front.jpg";

function createGeneration(
  overrides: Partial<FlatLayGeneration> = {},
): FlatLayGeneration {
  return {
    id: "b23bc8cc-d878-43ec-8b1f-d7c137f9a856",
    user_id: "a23bc8cc-d878-43ec-8b1f-d7c137f9a856",
    project_id: null,
    top_front_url: TOP_FRONT_URL,
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    status: "pending",
    stage: "preparing",
    output_url: null,
    error: null,
    error_code: null,
    product_category: null,
    product_type: null,
    recommended_presentation: null,
    detection_confidence: null,
    detection_json: null,
    output_mode: "single",
    product_image_urls: [TOP_FRONT_URL],
    batch_id: null,
    generation_note: null,
    background_preset: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    completed_at: null,
    ...overrides,
  };
}

describe("flat-lay generation view", () => {
  it("maps multi-product columns to the client view", () => {
    const view = toFlatLayGenerationView(
      createGeneration({
        output_mode: "combined",
        product_image_urls: [
          TOP_FRONT_URL,
          "https://example.com/bottom-front.jpg",
        ],
        batch_id: null,
      }),
    );

    expect(view.outputMode).toBe("combined");
    expect(view.productImageUrls).toEqual([
      TOP_FRONT_URL,
      "https://example.com/bottom-front.jpg",
    ]);
    expect(view.batchId).toBeNull();
  });

  it("treats a missing output_mode as single", () => {
    expect(
      resolveFlatLayOutputMode({
        output_mode: null,
      }),
    ).toBe("single");
  });
});

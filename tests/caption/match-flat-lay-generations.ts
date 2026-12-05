import { describe, expect, it } from "vitest";
import { matchFlatLayGenerationsByOutputUrls } from "@/services/captions/match-flat-lay-generations";
import { AppError } from "@/lib/errors";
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
    product_category: "bags",
    product_type: "tote",
    recommended_presentation: null,
    detection_confidence: 0.9,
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

describe("matchFlatLayGenerationsByOutputUrls", () => {
  it("orders generations to match selected URLs", () => {
    const first = makeGeneration({
      id: "a",
      output_url: "https://cdn.example.com/a.jpg",
    });
    const second = makeGeneration({
      id: "b",
      output_url: "https://cdn.example.com/b.jpg",
    });

    const matched = matchFlatLayGenerationsByOutputUrls(
      ["https://cdn.example.com/b.jpg", "https://cdn.example.com/a.jpg"],
      [first, second],
    );

    expect(matched.map((row) => row.id)).toEqual(["b", "a"]);
  });

  it("rejects non-Flat Lay URLs", () => {
    expect(() =>
      matchFlatLayGenerationsByOutputUrls(
        ["https://cdn.example.com/missing.jpg"],
        [makeGeneration()],
      ),
    ).toThrow(AppError);
  });
});

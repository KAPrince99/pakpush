import { describe, expect, it } from "vitest";
import { groupFlatLayGenerationsForLibrary } from "@/services/library/group-flat-lay-library-rows";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

function row(
  overrides: Partial<FlatLayGeneration> &
    Pick<FlatLayGeneration, "id" | "created_at" | "output_url">,
): FlatLayGeneration {
  return {
    user_id: "user-1",
    project_id: "project-1",
    status: "completed",
    stage: "saving",
    error: null,
    error_code: null,
    top_front_url: "https://cdn.example.com/p.jpg",
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    output_mode: "single",
    product_image_urls: ["https://cdn.example.com/p.jpg"],
    batch_id: null,
    product_category: null,
    product_type: null,
    recommended_presentation: null,
    detection_confidence: null,
    detection_json: null,
    generation_note: null,
    background_preset: null,
    completed_at: overrides.created_at,
    updated_at: overrides.created_at,
    ...overrides,
  };
}

describe("groupFlatLayGenerationsForLibrary", () => {
  it("keeps single and combined rows 1:1", () => {
    const single = row({
      id: "a",
      created_at: "2026-11-01T10:00:00.000Z",
      output_url: "https://cdn.example.com/single.jpg",
      output_mode: "single",
      batch_id: null,
    });
    const combined = row({
      id: "b",
      created_at: "2026-11-01T11:00:00.000Z",
      output_url: "https://cdn.example.com/combined.jpg",
      output_mode: "combined",
      product_image_urls: [
        "https://cdn.example.com/p1.jpg",
        "https://cdn.example.com/p2.jpg",
      ],
      batch_id: null,
    });

    const grouped = groupFlatLayGenerationsForLibrary([single, combined]);

    expect(grouped).toHaveLength(2);
    expect(grouped.map((item) => item.generation.id)).toEqual(["b", "a"]);
    expect(grouped.every((item) => item.batchSize === 1)).toBe(true);
  });

  it("collapses Separate siblings into one card with earliest id", () => {
    const batchId = "11111111-1111-4111-8111-111111111111";
    const first = row({
      id: "first",
      created_at: "2026-11-01T10:00:00.000Z",
      output_url: "https://cdn.example.com/out-1.jpg",
      output_mode: "separate",
      batch_id: batchId,
      product_image_urls: ["https://cdn.example.com/p1.jpg"],
      top_front_url: "https://cdn.example.com/p1.jpg",
    });
    const second = row({
      id: "second",
      created_at: "2026-11-01T10:00:01.000Z",
      output_url: "https://cdn.example.com/out-2.jpg",
      output_mode: "separate",
      batch_id: batchId,
      product_image_urls: ["https://cdn.example.com/p2.jpg"],
      top_front_url: "https://cdn.example.com/p2.jpg",
    });

    const grouped = groupFlatLayGenerationsForLibrary([second, first]);

    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.generation.id).toBe("first");
    expect(grouped[0]?.generation.output_url).toBe(
      "https://cdn.example.com/out-2.jpg",
    );
    expect(grouped[0]?.batchSize).toBe(2);
  });

  it("orders grouped rows newest first so library paging stays stable", () => {
    const older = row({
      id: "older",
      created_at: "2026-11-01T09:00:00.000Z",
      output_url: "https://cdn.example.com/older.jpg",
      output_mode: "single",
      batch_id: null,
    });
    const batchId = "22222222-2222-4222-8222-222222222222";
    const newerSeparate = row({
      id: "newer",
      created_at: "2026-11-01T12:00:00.000Z",
      output_url: "https://cdn.example.com/newer.jpg",
      output_mode: "separate",
      batch_id: batchId,
    });

    const grouped = groupFlatLayGenerationsForLibrary([older, newerSeparate]);

    expect(grouped.map((item) => item.generation.id)).toEqual([
      "newer",
      "older",
    ]);
  });
});

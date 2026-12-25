import { beforeEach, describe, expect, it, vi } from "vitest";

const { removeObjectsMock, fromMock } = vi.hoisted(() => ({
  removeObjectsMock: vi.fn(),
  fromMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    from: fromMock,
  }),
}));

vi.mock("@/services/storage", () => ({
  getGenerationStoragePath: (url: string) =>
    url.includes("cdn.example.com")
      ? url.replace("https://cdn.example.com/", "generations/")
      : null,
  generationOwnedStoragePath: (url: string) =>
    url.includes("cdn.example.com")
      ? url.replace("https://cdn.example.com/", "generations/")
      : null,
  removeGenerationObjects: removeObjectsMock,
}));

import { deleteFlatLayGeneration } from "@/services/flat-lay-generations/flat-lay-generation-write.service";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

function sibling(
  overrides: Partial<FlatLayGeneration> & Pick<FlatLayGeneration, "id">,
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
    output_mode: "separate",
    product_image_urls: ["https://cdn.example.com/p.jpg"],
    batch_id: "11111111-1111-4111-8111-111111111111",
    product_category: null,
    product_type: null,
    recommended_presentation: null,
    detection_confidence: null,
    detection_json: null,
    generation_note: null,
    background_preset: null,
    created_at: "2026-11-01T10:00:00.000Z",
    updated_at: "2026-11-01T10:00:00.000Z",
    completed_at: "2026-11-01T10:00:00.000Z",
    output_url: "https://cdn.example.com/out.jpg",
    ...overrides,
  };
}

function thenable<T>(value: T) {
  return {
    then: (onFulfilled: (value: T) => unknown) =>
      Promise.resolve(value).then(onFulfilled),
  };
}

describe("deleteFlatLayGeneration cascade", () => {
  beforeEach(() => {
    removeObjectsMock.mockReset();
    fromMock.mockReset();
    removeObjectsMock.mockResolvedValue(undefined);
  });

  it("deletes all Separate siblings and their storage", async () => {
    const batchId = "11111111-1111-4111-8111-111111111111";
    const a = sibling({
      id: "a",
      batch_id: batchId,
      output_url: "https://cdn.example.com/out-a.jpg",
      product_image_urls: ["https://cdn.example.com/p1.jpg"],
      top_front_url: "https://cdn.example.com/p1.jpg",
    });
    const b = sibling({
      id: "b",
      batch_id: batchId,
      output_url: "https://cdn.example.com/out-b.jpg",
      product_image_urls: ["https://cdn.example.com/p2.jpg"],
      top_front_url: "https://cdn.example.com/p2.jpg",
    });

    let call = 0;
    fromMock.mockImplementation(() => {
      call += 1;

      // 1) getById
      if (call === 1) {
        const chain: Record<string, unknown> = {};
        chain.select = () => chain;
        chain.eq = () => chain;
        chain.maybeSingle = () =>
          Promise.resolve({ data: a, error: null });
        return chain;
      }

      // 2) listByBatchId
      if (call === 2) {
        const chain: Record<string, unknown> = {};
        chain.select = () => chain;
        chain.eq = () => chain;
        chain.order = () =>
          thenable({ data: [a, b], error: null });
        return chain;
      }

      // 3) delete by batch_id
      const chain: Record<string, unknown> = {};
      chain.delete = () => chain;
      chain.eq = () => chain;
      Object.assign(
        chain,
        thenable({ error: null }),
      );
      return chain;
    });

    const result = await deleteFlatLayGeneration("user-1", "a");

    expect(result).toEqual({
      id: "a",
      batchId,
      deletedIds: ["a", "b"],
    });
    expect(removeObjectsMock).toHaveBeenCalledWith(
      expect.arrayContaining([
        "generations/out-a.jpg",
        "generations/out-b.jpg",
        "generations/p1.jpg",
        "generations/p2.jpg",
      ]),
    );
    expect(fromMock).toHaveBeenCalledTimes(3);
  });
});

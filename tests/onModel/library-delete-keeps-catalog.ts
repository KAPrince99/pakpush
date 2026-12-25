import { beforeEach, describe, expect, it, vi } from "vitest";

const { fromMock, removeMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  removeMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    from: fromMock,
    storage: {
      from: () => ({
        remove: removeMock,
      }),
    },
  }),
}));

import { deleteOnModelGeneration } from "@/services/on-model-generations/on-model-generation-write.service";
import type { OnModelGeneration } from "@/types/on-model-generation";

const CATALOG_TOP =
  "https://cdn.example.com/storage/v1/object/public/generations/user-1/catalog/puffy-jacket.jpg";
const CATALOG_BOTTOM =
  "https://cdn.example.com/storage/v1/object/public/generations/user-1/catalog/camo-pants.webp";
const OUTPUT_URL =
  "https://cdn.example.com/storage/v1/object/public/generations/user-1/look-1/output.webp";

function look(): OnModelGeneration {
  return {
    id: "look-1",
    user_id: "user-1",
    project_id: "project-1",
    model_ref: "ayo",
    model_source: "preset",
    model_image_url: "/models/Ayo.png",
    top_front_url: CATALOG_TOP,
    top_back_url: null,
    bottom_front_url: CATALOG_BOTTOM,
    bottom_back_url: null,
    status: "completed",
    stage: "saving",
    output_url: OUTPUT_URL,
    output_back_url: null,
    output_choice: "front",
    error: null,
    error_code: null,
    generation_note: null,
    background_preset: "ivory",
    background_scene_id: null,
    created_at: "2026-12-23T16:59:35.000Z",
    updated_at: "2026-12-23T17:00:17.000Z",
    completed_at: "2026-12-23T17:00:17.000Z",
  };
}

function thenable<T>(value: T) {
  return {
    then: (onFulfilled: (value: T) => unknown) =>
      Promise.resolve(value).then(onFulfilled),
  };
}

describe("deleteOnModelGeneration", () => {
  beforeEach(() => {
    fromMock.mockReset();
    removeMock.mockReset();
    removeMock.mockResolvedValue({ error: null });
  });

  it("deletes the look output and keeps the catalog photos", async () => {
    const generation = look();
    let call = 0;

    fromMock.mockImplementation(() => {
      call += 1;

      if (call === 1) {
        const chain: Record<string, unknown> = {};
        chain.select = () => chain;
        chain.eq = () => chain;
        chain.maybeSingle = () =>
          Promise.resolve({ data: generation, error: null });
        return chain;
      }

      const chain: Record<string, unknown> = {};
      chain.delete = () => chain;
      chain.eq = () => chain;
      Object.assign(chain, thenable({ error: null }));
      return chain;
    });

    await deleteOnModelGeneration("user-1", "look-1");

    expect(removeMock).toHaveBeenCalledWith(["user-1/look-1/output.webp"]);
    expect(removeMock.mock.calls[0]?.[0]).not.toEqual(
      expect.arrayContaining([
        "user-1/catalog/puffy-jacket.jpg",
        "user-1/catalog/camo-pants.webp",
      ]),
    );
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const uploadBufferInstagramExport = vi.hoisted(() =>
  vi.fn(
    async (
      _userId: string,
      _operationId: string,
      index: number,
      _body: Buffer,
    ) => ({
      path: `buffer/user-1/operation-1/ig/${index}.jpg`,
      publicUrl: `https://cdn.example.com/buffer/ig-${index}.jpg`,
    }),
  ),
);

const toInstagramFeedImage = vi.hoisted(() =>
  vi.fn(async (imageBuffer: Buffer) => ({
    imageBuffer,
    contentType: "image/jpeg" as const,
  })),
);

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: vi.fn(),
}));

vi.mock("@/services/storage", () => ({
  uploadBufferInstagramExport,
}));

vi.mock("@/lib/buffer/instagram-export", () => ({
  toInstagramFeedImage,
}));

import { ensureInstagramFeedImageUrls } from "@/services/buffer/instagram-feed-images.service";
import { isBufferInstagramService } from "@/lib/buffer/image-assets";
import { buildBufferInstagramExportPath } from "@/services/storage/generation-storage.service";

describe("isBufferInstagramService", () => {
  it("matches Instagram channel services only", () => {
    expect(isBufferInstagramService("instagram")).toBe(true);
    expect(isBufferInstagramService("Instagram")).toBe(true);
    expect(isBufferInstagramService("twitter")).toBe(false);
    expect(isBufferInstagramService("x")).toBe(false);
  });
});

describe("buildBufferInstagramExportPath", () => {
  it("scopes Instagram variants by user and operation", () => {
    expect(buildBufferInstagramExportPath("user-1", "operation-9", 0)).toBe(
      "buffer/user-1/operation-9/ig/0.jpg",
    );
  });
});

describe("ensureInstagramFeedImageUrls", () => {
  beforeEach(() => {
    uploadBufferInstagramExport.mockClear();
    toInstagramFeedImage.mockClear();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
      })),
    );
  });

  it("transforms and uploads each source image for Instagram", async () => {
    const urls = await ensureInstagramFeedImageUrls({
      userId: "user-1",
      operationId: "operation-1",
      imageUrls: [
        "https://cdn.example.com/front.jpg",
        "https://cdn.example.com/back.jpg",
      ],
    });

    expect(toInstagramFeedImage).toHaveBeenCalledTimes(2);
    expect(uploadBufferInstagramExport).toHaveBeenCalledTimes(2);
    expect(uploadBufferInstagramExport.mock.calls[0]?.slice(0, 3)).toEqual([
      "user-1",
      "operation-1",
      0,
    ]);
    expect(urls).toEqual([
      "https://cdn.example.com/buffer/ig-0.jpg",
      "https://cdn.example.com/buffer/ig-1.jpg",
    ]);
  });
});

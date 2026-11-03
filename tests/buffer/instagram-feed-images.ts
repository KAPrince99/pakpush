import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: vi.fn(),
}));

const uploadBufferInstagramExport = vi.hoisted(() =>
  vi.fn(
    async (
      _userId: string,
      _operationId: string,
      index: number,
      _body: Buffer,
      _options: { contentType: string },
    ) => ({
      path: `buffer/user-1/op-1/ig/${index}.jpg`,
      publicUrl: `https://cdn.example.com/ig/${index}.jpg`,
    }),
  ),
);

const toInstagramFeedImage = vi.hoisted(() =>
  vi.fn(async (_buffer: Buffer) => ({
    imageBuffer: Buffer.from("ig-jpeg"),
    contentType: "image/jpeg" as const,
  })),
);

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
  it("detects Instagram channels only", () => {
    expect(isBufferInstagramService("instagram")).toBe(true);
    expect(isBufferInstagramService("Instagram")).toBe(true);
    expect(isBufferInstagramService("twitter")).toBe(false);
    expect(isBufferInstagramService("x")).toBe(false);
  });
});

describe("buildBufferInstagramExportPath", () => {
  it("stores variants under buffer/{user}/{op}/ig/", () => {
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

  it("transforms and uploads each source image", async () => {
    const urls = await ensureInstagramFeedImageUrls({
      userId: "user-1",
      operationId: "op-1",
      imageUrls: [
        "https://cdn.example.com/front.webp",
        "https://cdn.example.com/back.webp",
      ],
    });

    expect(urls).toEqual([
      "https://cdn.example.com/ig/0.jpg",
      "https://cdn.example.com/ig/1.jpg",
    ]);
    expect(toInstagramFeedImage).toHaveBeenCalledTimes(2);
    expect(uploadBufferInstagramExport).toHaveBeenCalledTimes(2);
    expect(uploadBufferInstagramExport.mock.calls[0]?.slice(0, 3)).toEqual([
      "user-1",
      "op-1",
      0,
    ]);
  });
});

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
      options: { contentType: string; format?: "post" | "story" },
    ) => {
      const folder = options.format === "story" ? "ig-story" : "ig";
      return {
        path: `buffer/user-1/op-1/${folder}/${index}.jpg`,
        publicUrl: `https://cdn.example.com/${folder}/${index}.jpg`,
      };
    },
  ),
);

const toInstagramFeedImage = vi.hoisted(() =>
  vi.fn(async (_buffer: Buffer) => ({
    imageBuffer: Buffer.from("ig-feed-jpeg"),
    contentType: "image/jpeg" as const,
  })),
);

const toInstagramStoryImage = vi.hoisted(() =>
  vi.fn(async (_buffer: Buffer) => ({
    imageBuffer: Buffer.from("ig-story-jpeg"),
    contentType: "image/jpeg" as const,
  })),
);

vi.mock("@/services/storage", () => ({
  uploadBufferInstagramExport,
}));

vi.mock("@/lib/buffer/instagram-export", () => ({
  toInstagramFeedImage,
  toInstagramStoryImage,
}));

import {
  ensureInstagramExportImageUrls,
  ensureInstagramFeedImageUrls,
} from "@/services/buffer/instagram-feed-images.service";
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
  it("stores feed variants under buffer/{user}/{op}/ig/", () => {
    expect(buildBufferInstagramExportPath("user-1", "operation-9", 0)).toBe(
      "buffer/user-1/operation-9/ig/0.jpg",
    );
  });

  it("stores story variants under buffer/{user}/{op}/ig-story/", () => {
    expect(
      buildBufferInstagramExportPath("user-1", "operation-9", 0, "jpg", "story"),
    ).toBe("buffer/user-1/operation-9/ig-story/0.jpg");
  });
});

describe("ensureInstagramExportImageUrls", () => {
  beforeEach(() => {
    uploadBufferInstagramExport.mockClear();
    toInstagramFeedImage.mockClear();
    toInstagramStoryImage.mockClear();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
      })),
    );
  });

  it("transforms and uploads feed images by default", async () => {
    const urls = await ensureInstagramExportImageUrls({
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
    expect(toInstagramStoryImage).not.toHaveBeenCalled();
    expect(uploadBufferInstagramExport).toHaveBeenCalledTimes(2);
    expect(uploadBufferInstagramExport.mock.calls[0]?.[4]).toEqual(
      expect.objectContaining({ format: "post" }),
    );
  });

  it("transforms and uploads story images at 9:16", async () => {
    const urls = await ensureInstagramExportImageUrls({
      userId: "user-1",
      operationId: "op-1",
      imageUrls: ["https://cdn.example.com/front.webp"],
      format: "story",
    });

    expect(urls).toEqual(["https://cdn.example.com/ig-story/0.jpg"]);
    expect(toInstagramStoryImage).toHaveBeenCalledTimes(1);
    expect(toInstagramFeedImage).not.toHaveBeenCalled();
    expect(uploadBufferInstagramExport.mock.calls[0]?.[4]).toEqual(
      expect.objectContaining({ format: "story" }),
    );
  });

  it("keeps ensureInstagramFeedImageUrls as a post/feed alias", async () => {
    const urls = await ensureInstagramFeedImageUrls({
      userId: "user-1",
      operationId: "op-1",
      imageUrls: ["https://cdn.example.com/front.webp"],
    });

    expect(urls).toEqual(["https://cdn.example.com/ig/0.jpg"]);
    expect(toInstagramFeedImage).toHaveBeenCalledTimes(1);
  });
});

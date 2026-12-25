import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  getCompletedFlatLayGenerationsByOutputUrlsMock,
  getCompletedOnModelGenerationsByOutputUrlsMock,
  getCompletedImageReferenceGenerationsByOutputUrlsMock,
} = vi.hoisted(() => ({
  getCompletedFlatLayGenerationsByOutputUrlsMock: vi.fn(),
  getCompletedOnModelGenerationsByOutputUrlsMock: vi.fn(),
  getCompletedImageReferenceGenerationsByOutputUrlsMock: vi.fn(),
}));

vi.mock("@/services/flat-lay-generations", () => ({
  getCompletedFlatLayGenerationsByOutputUrls:
    getCompletedFlatLayGenerationsByOutputUrlsMock,
}));

vi.mock("@/services/on-model-generations", () => ({
  getCompletedOnModelGenerationsByOutputUrls:
    getCompletedOnModelGenerationsByOutputUrlsMock,
}));

vi.mock("@/services/image-reference-generations", () => ({
  getCompletedImageReferenceGenerationsByOutputUrls:
    getCompletedImageReferenceGenerationsByOutputUrlsMock,
}));

import { resolveCaptionContext } from "@/services/captions/resolve-caption-context";

const IMAGE_URL = "https://cdn.example.com/on-look.jpg";

describe("resolveCaptionContext", () => {
  beforeEach(() => {
    getCompletedFlatLayGenerationsByOutputUrlsMock.mockReset();
    getCompletedOnModelGenerationsByOutputUrlsMock.mockReset();
    getCompletedImageReferenceGenerationsByOutputUrlsMock.mockReset();
    getCompletedFlatLayGenerationsByOutputUrlsMock.mockResolvedValue([]);
    getCompletedImageReferenceGenerationsByOutputUrlsMock.mockResolvedValue([]);
    getCompletedOnModelGenerationsByOutputUrlsMock.mockResolvedValue([
      {
        id: "om-1",
        output_url: IMAGE_URL,
        output_back_url: null,
        top_front_url: "https://cdn.example.com/top.jpg",
        top_back_url: null,
        bottom_front_url: "https://cdn.example.com/bottom.jpg",
        bottom_back_url: null,
        generation_note: null,
        project_id: "project-1",
      },
    ]);
  });

  it("does not send an internal project name to the caption writer", async () => {
    const context = await resolveCaptionContext({
      userId: "user-1",
      imageUrls: [IMAGE_URL],
    });

    expect(context.projectName).toBeUndefined();
    expect(context.productImageUrls).toEqual([IMAGE_URL]);
    expect(context.selectedProducts).toBe("top, bottom");
  });

  it("uses caller-supplied garment names instead of slot labels", async () => {
    const context = await resolveCaptionContext({
      userId: "user-1",
      imageUrls: [IMAGE_URL],
      selectedProducts: "Red Nike jacket, Sea blue Jeans",
      instructions: "Promote these catalog garments from the finished look.",
    });

    expect(context.selectedProducts).toBe("Red Nike jacket, Sea blue Jeans");
    expect(context.projectName).toBeUndefined();
    expect(context.productImageUrls).toEqual([IMAGE_URL]);
  });
});

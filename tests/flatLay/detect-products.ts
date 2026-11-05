import { beforeEach, describe, expect, it, vi } from "vitest";

const detectFlatLayProductMock = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));

vi.mock("@/lib/ai/flat-lay/detect-product", () => ({
  detectFlatLayProduct: detectFlatLayProductMock,
}));

import {
  deriveFlatLayCompositionType,
  detectFlatLayProducts,
} from "@/lib/ai/flat-lay/detect-products";

describe("deriveFlatLayCompositionType", () => {
  it("returns outfit when every product is clothing", () => {
    expect(
      deriveFlatLayCompositionType([
        { category: "clothing" },
        { category: "clothing" },
      ]),
    ).toBe("outfit");
  });

  it("returns multi_product when categories are mixed", () => {
    expect(
      deriveFlatLayCompositionType([
        { category: "clothing" },
        { category: "shoes" },
      ]),
    ).toBe("multi_product");
  });
});

describe("detectFlatLayProducts", () => {
  beforeEach(() => {
    detectFlatLayProductMock.mockReset();
  });

  it("detects each url independently and attaches image indexes", async () => {
    detectFlatLayProductMock
      .mockResolvedValueOnce({
        category: "clothing",
        clothingSubtype: "tops",
        productType: "shirt",
        recommendedPresentation: "flat lay",
        confidence: 0.9,
      })
      .mockResolvedValueOnce({
        category: "clothing",
        clothingSubtype: "bottoms",
        productType: "trousers",
        recommendedPresentation: "flat lay",
        confidence: 0.88,
      });

    const result = await detectFlatLayProducts([
      "https://cdn.example.com/shirt.jpg",
      "https://cdn.example.com/trousers.jpg",
    ]);

    expect(detectFlatLayProductMock).toHaveBeenCalledTimes(2);
    expect(result.compositionType).toBe("outfit");
    expect(result.products.map((product) => product.imageIndex)).toEqual([
      0, 1,
    ]);
    expect(result.products[0]?.productType).toBe("shirt");
    expect(result.products[1]?.productType).toBe("trousers");
  });

  it("rejects fewer than two urls", async () => {
    await expect(
      detectFlatLayProducts(["https://cdn.example.com/only.jpg"]),
    ).rejects.toMatchObject({
      message: expect.stringContaining("between 2 and 4"),
    });
    expect(detectFlatLayProductMock).not.toHaveBeenCalled();
  });
});

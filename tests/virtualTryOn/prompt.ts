import { describe, expect, it } from "vitest";
import { CUSTOM_PRODUCT_REF } from "@/features/products/catalog";
import type { Product } from "@/features/products/types";
import { buildVirtualTryOnPrompt } from "@/features/virtual-try-on/prompt";

const catalogProduct: Product = {
  id: "orange-glasses",
  name: "Glasses with Orange Lens",
  color: "Orange",
  imageUrl: "/product/packshot-orange-v2.png",
  category: "glasses",
  frameMaterial: "lightweight polycarbonate",
  lensDescription:
    "opaque mirrored orange-gold sports iridium lenses — not transparent, not see-through, eyes not visible through the lenses",
  sideImageUrl: "/product/packshot-orange-angle.png",
};

const customProduct: Product = {
  id: CUSTOM_PRODUCT_REF,
  name: "Custom glasses",
  color: "Custom",
  imageUrl: "https://cdn.example.com/glasses.jpg",
  category: "glasses",
};

describe("buildVirtualTryOnPrompt", () => {
  it("uses the legacy high-fidelity try-on prompt", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).toContain("This is a high-fidelity virtual try-on.");
    expect(prompt).toContain("The first image is the real person/model.");
    expect(prompt).toContain(
      "The second image is the exact product that must be worn by the model",
    );
    expect(prompt).toContain("PRODUCT FIDELITY is the highest priority");
    expect(prompt).toContain("SPORTS-EYEWEAR FIT is second priority");
  });

  it("does not reference side, clothing, or shape-support images", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).not.toContain("SAME product photographed from the side");
    expect(prompt).not.toContain("shape reference");
    expect(prompt).not.toContain("Dress the model in that exact shirt");
    expect(prompt).not.toMatch(/third image/i);
    expect(prompt).not.toMatch(/fourth image/i);
  });

  it("includes catalog color and product detail text", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).toContain("The product has orange lenses.");
    expect(prompt).toContain(
      "opaque mirrored orange-gold sports iridium lenses — not transparent, not see-through, eyes not visible through the lenses",
    );
  });

  it("uses custom-upload wording for uploaded glasses", () => {
    const prompt = buildVirtualTryOnPrompt(customProduct);

    expect(prompt).toContain("Copy the uploaded glasses exactly for the front.");
    expect(prompt).not.toContain("The product has custom lenses");
    expect(prompt).toContain("Place the glasses naturally on the face");
  });

  it("appends a generation note when provided", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct, "keep soft daylight");

    expect(prompt).toContain("User notes");
    expect(prompt).toContain("keep soft daylight");
  });
});

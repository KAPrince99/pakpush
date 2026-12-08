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
  it("describes exactly two input images", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).toContain("exactly two input images");
    expect(prompt).toContain(
      "IMAGE 1 is the original photograph of the person",
    );
    expect(prompt).toContain("IMAGE 2 is the glasses product packshot");
    expect(prompt).not.toMatch(/fourth image/i);
  });

  it("requires preserve-all and glasses-only edit", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).toContain("PRESERVATION IS CRITICAL");
    expect(prompt).toContain(
      "TASK: Put the exact glasses from IMAGE 2 on the person in IMAGE 1",
    );
    expect(prompt).toContain(
      "person naturally wearing the exact glasses from IMAGE 2",
    );
    expect(prompt).not.toMatch(/campaign photograph/i);
    expect(prompt).not.toMatch(/dress the model/i);
    expect(prompt).not.toMatch(/uploaded top/i);
  });

  it("requires pose-aware temples without inventing product geometry", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).toContain("three-quarter");
    expect(prompt).toContain("temples");
    expect(prompt).toContain("Never make them rounder, softer, or more fashion-like");
    expect(prompt).toContain("never floating, disconnected, distorted, or pasted on");
  });

  it("includes optics and environment-aware reflection guidance", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).toContain("LENS OPTICS");
    expect(prompt).toContain("ENVIRONMENT-AWARE REFLECTIONS");
    expect(prompt).toContain("LIGHTING:");
    expect(prompt).toContain(
      "Orange mirrored and other mirrored/iridium lenses are non-see-through",
    );
  });

  it("uses catalog color and detail text without side-image language", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).toContain("Product note: orange lenses");
    expect(prompt).toContain(
      "opaque mirrored orange-gold sports iridium lenses — not transparent, not see-through, eyes not visible through the lenses",
    );
    expect(prompt).toContain("Product facts (IMAGE 2 wins if different)");
    expect(prompt).not.toContain("SAME product photographed from the side");
    expect(prompt).not.toContain("shape reference");
  });

  it("uses custom-upload wording for uploaded glasses", () => {
    const prompt = buildVirtualTryOnPrompt(customProduct);

    expect(prompt).toContain(
      "IMAGE 2 is the sole reference for the glasses. Follow its design, lens color, and see-through behavior exactly.",
    );
    expect(prompt).toContain("do not reveal the eyes");
    expect(prompt).not.toContain("Product note: custom lenses");
  });

  it("locks product identity and keeps black/orange non-see-through", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct);

    expect(prompt).toContain("same product, not a similar pair");
    expect(prompt).toContain(
      "These lenses are non-see-through; eyes must not be visible through them.",
    );
    expect(prompt).toContain("black, gray, and orange must not");
    expect(prompt).toContain(
      "Never make black, gray, dark, or mirrored lenses transparent just to preserve eye visibility",
    );
  });

  it("appends a generation note when provided", () => {
    const prompt = buildVirtualTryOnPrompt(catalogProduct, "keep soft daylight");

    expect(prompt).toContain("User notes");
    expect(prompt).toContain("keep soft daylight");
  });
});

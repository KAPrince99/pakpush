import { describe, expect, it } from "vitest";
import {
  buildGenerateCaptionUserText,
  captionSystemPromptForStudio,
  FLAT_LAY_CAPTION_SYSTEM_PROMPT,
  IMAGE_REFERENCE_CAPTION_SYSTEM_PROMPT,
  ON_MODEL_CAPTION_SYSTEM_PROMPT,
} from "@/lib/ai/caption/prompts";

describe("buildGenerateCaptionUserText", () => {
  it("marks missing metadata explicitly", () => {
    const text = buildGenerateCaptionUserText({
      productImageUrls: ["https://cdn.example.com/a.jpg"],
      studio: "flat_lay",
    });

    expect(text).toContain("(none provided — rely on the image alone)");
    expect(text).toContain("Write one social caption for the product");
  });

  it("includes clothing kind and platform when present", () => {
    const text = buildGenerateCaptionUserText({
      productImageUrls: ["https://cdn.example.com/a.jpg"],
      studio: "flat_lay",
      productKind: "bottoms",
      productType: "white trousers",
      platform: "instagram",
    });

    expect(text).toContain("product kind: bottoms");
    expect(text).toContain("product type: white trousers");
    expect(text).toContain("platform: instagram");
  });

  it("asks On-Model captions to promote selected products", () => {
    const text = buildGenerateCaptionUserText({
      productImageUrls: ["https://cdn.example.com/on.jpg"],
      studio: "on_model",
      selectedProducts: "top, bottom",
    });

    expect(text).toContain("promotes the selected products");
    expect(text).toContain("products to promote: top, bottom");
  });

  it("asks Image Reference captions to promote selected products in lifestyle images", () => {
    const text = buildGenerateCaptionUserText({
      productImageUrls: ["https://cdn.example.com/ir.jpg"],
      studio: "image_reference",
      selectedProducts: "top, bottom",
    });

    expect(text).toContain("attached lifestyle image(s)");
    expect(text).toContain("products to promote: top, bottom");
  });
});

describe("studio system prompts", () => {
  it("uses the Flat Lay appealing packshot prompt", () => {
    expect(FLAT_LAY_CAPTION_SYSTEM_PROMPT).toContain(
      "make their products more appealing",
    );
    expect(FLAT_LAY_CAPTION_SYSTEM_PROMPT).toContain(
      "complement the image and make the product more appealing",
    );
    expect(FLAT_LAY_CAPTION_SYSTEM_PROMPT).toContain(
      "views of the same product",
    );
    expect(FLAT_LAY_CAPTION_SYSTEM_PROMPT).not.toContain("outfit");
    expect(captionSystemPromptForStudio("flat_lay")).toBe(
      FLAT_LAY_CAPTION_SYSTEM_PROMPT,
    );
  });

  it("uses the On-Model promotional product-focus prompt", () => {
    expect(ON_MODEL_CAPTION_SYSTEM_PROMPT).toContain(
      "promotional captions, not describing or analyzing photographs",
    );
    expect(ON_MODEL_CAPTION_SYSTEM_PROMPT).toContain(
      "When metadata lists products to promote",
    );
    expect(ON_MODEL_CAPTION_SYSTEM_PROMPT).toContain(
      "If both are listed, promote them together naturally",
    );
    expect(ON_MODEL_CAPTION_SYSTEM_PROMPT).toContain(
      "lightly nod to the outfit feel or occasion",
    );
    expect(ON_MODEL_CAPTION_SYSTEM_PROMPT).toContain(
      "rather than separate front and back variants",
    );
    expect(captionSystemPromptForStudio("on_model")).toBe(
      ON_MODEL_CAPTION_SYSTEM_PROMPT,
    );
  });

  it("uses the Image Reference lifestyle product-focus prompt", () => {
    expect(IMAGE_REFERENCE_CAPTION_SYSTEM_PROMPT).toContain(
      "real-life or lifestyle situation",
    );
    expect(IMAGE_REFERENCE_CAPTION_SYSTEM_PROMPT).toContain(
      "Keep the products first",
    );
    expect(IMAGE_REFERENCE_CAPTION_SYSTEM_PROMPT).toContain(
      "Do not sell the location, furniture, décor, or scene itself",
    );
    expect(IMAGE_REFERENCE_CAPTION_SYSTEM_PROMPT).toContain(
      "When metadata lists products to promote",
    );
    expect(captionSystemPromptForStudio("image_reference")).toBe(
      IMAGE_REFERENCE_CAPTION_SYSTEM_PROMPT,
    );
  });
});

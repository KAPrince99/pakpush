import { describe, expect, it } from "vitest";
import {
  estimateAiCaptionCredits,
  estimateFlatLayCredits,
  estimateImageReferenceCredits,
  estimateOnModelCredits,
  estimateCreditsForTool,
  creditsPerImage,
} from "@/features/usage/credit-costs";

describe("credit costs", () => {
  it("charges two credits for single and combined flat lay", () => {
    expect(
      estimateFlatLayCredits({ outputMode: "single", productCount: 1 }),
    ).toBe(2);
    expect(
      estimateFlatLayCredits({ outputMode: "combined", productCount: 4 }),
    ).toBe(2);
  });

  it("charges two credits per separate flat lay product", () => {
    expect(
      estimateFlatLayCredits({ outputMode: "separate", productCount: 3 }),
    ).toBe(6);
  });

  it("charges on-model three credits per image", () => {
    expect(creditsPerImage("on_model")).toBe(3);
    expect(estimateOnModelCredits("front")).toBe(3);
    expect(estimateOnModelCredits("front_and_back")).toBe(6);
  });

  it("charges three credits for image reference", () => {
    expect(estimateImageReferenceCredits()).toBe(3);
  });

  it("charges one credit for AI caption generate", () => {
    expect(creditsPerImage("ai_caption")).toBe(1);
    expect(estimateAiCaptionCredits()).toBe(1);
  });

  it("routes tool estimates", () => {
    expect(
      estimateCreditsForTool("flat_lay", {
        outputMode: "separate",
        productCount: 2,
      }),
    ).toBe(4);
    expect(
      estimateCreditsForTool("on_model", { outputChoice: "front_and_back" }),
    ).toBe(6);
    expect(estimateCreditsForTool("image_reference", {})).toBe(3);
    expect(estimateCreditsForTool("ai_caption", {})).toBe(1);
  });
});

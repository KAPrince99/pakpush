import {
  CREDITS_PER_IMAGE,
  type CreditTool,
} from "@/features/usage/constants";

export function creditsPerImage(tool: CreditTool) {
  return CREDITS_PER_IMAGE[tool];
}

export function estimateFlatLayCredits(input: {
  outputMode: "single" | "combined" | "separate";
  productCount: number;
}) {
  const perImage = CREDITS_PER_IMAGE.flat_lay;
  if (input.outputMode === "separate") {
    return Math.max(perImage, input.productCount * perImage);
  }

  return perImage;
}

export function estimateOnModelCredits(outputChoice: "front" | "front_and_back") {
  const perImage = CREDITS_PER_IMAGE.on_model;
  return outputChoice === "front_and_back" ? perImage * 2 : perImage;
}

export function estimateImageReferenceCredits() {
  return CREDITS_PER_IMAGE.image_reference;
}

export function estimateAiCaptionCredits() {
  return CREDITS_PER_IMAGE.ai_caption;
}

export function estimateVirtualTryOnCredits() {
  return CREDITS_PER_IMAGE.virtual_try_on;
}

export function estimateCreditsForTool(
  tool: CreditTool,
  details:
    | { outputMode: "single" | "combined" | "separate"; productCount: number }
    | { outputChoice: "front" | "front_and_back" }
    | Record<string, never>,
) {
  if (
    tool === "flat_lay" &&
    "outputMode" in details &&
    "productCount" in details
  ) {
    return estimateFlatLayCredits({
      outputMode: details.outputMode,
      productCount: details.productCount,
    });
  }

  if (tool === "on_model" && "outputChoice" in details) {
    return estimateOnModelCredits(details.outputChoice);
  }

  if (tool === "ai_caption") {
    return estimateAiCaptionCredits();
  }

  if (tool === "virtual_try_on") {
    return estimateVirtualTryOnCredits();
  }

  return estimateImageReferenceCredits();
}

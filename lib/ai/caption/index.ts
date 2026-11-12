export { CAPTION_VISION_MODEL, getCaptionOpenAIClient } from "@/lib/ai/caption/client";
export { generateProductCaption } from "@/lib/ai/caption/generate";
export { buildFlatLayCaptionHints } from "@/lib/ai/caption/build-flat-lay-hints";
export {
  buildGarmentSlotCaptionHints,
  buildImageReferenceCaptionHints,
  buildOnModelCaptionHints,
} from "@/lib/ai/caption/build-on-model-hints";
export {
  matchCaptionSourcesByImageUrls,
  UNSUPPORTED_CAPTION_IMAGE_MESSAGE,
} from "@/lib/ai/caption/match-caption-sources";
export { matchFlatLayGenerationsByOutputUrls } from "@/lib/ai/caption/match-flat-lay-generations";
export {
  captionSystemPromptForStudio,
  FLAT_LAY_CAPTION_SYSTEM_PROMPT,
  GENERATE_PRODUCT_CAPTION_SYSTEM_PROMPT,
  IMAGE_REFERENCE_CAPTION_SYSTEM_PROMPT,
  ON_MODEL_CAPTION_SYSTEM_PROMPT,
} from "@/lib/ai/caption/prompts";
export { resolveCaptionContext } from "@/lib/ai/caption/resolve-caption-context";
export { resolveFlatLayCaptionContext } from "@/lib/ai/caption/resolve-flat-lay-context";
export type { CaptionProductContext, CaptionStudio } from "@/lib/ai/caption/types";

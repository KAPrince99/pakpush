import type { AiObservabilityContext } from "@/lib/ai/posthog-openai";

export type ImageInput = {
  data: Buffer;
  contentType: string;
  filename: string;
};

export type AiImageGenerationRequest = {
  observability: AiObservabilityContext;
};

export type TryOnRequest = AiImageGenerationRequest & {
  modelImage: ImageInput;
  productImage: ImageInput;
  /** Same SKU from the side — temples, hinge, and wrap. */
  sideImage?: ImageInput;
  /** Optional top-only garment photo. */
  clothingImage?: ImageInput;
  /** Same frame in a high-contrast colorway; geometry/scale reference only. */
  shapeReferenceImage?: ImageInput;
  prompt: string;
};

export type StudioPortraitRequest = AiImageGenerationRequest & {
  /** Catalog look guide only — not the subject’s identity. */
  styleReferenceImage: ImageInput;
  /** One or more photos of the real person. */
  sourceImages: ImageInput[];
  prompt: string;
};

export type ReferenceTryOnRequest = AiImageGenerationRequest & {
  referenceImage: ImageInput;
  modelImage: ImageInput;
  productImage: ImageInput;
  /** Same frame in a high-contrast colorway; geometry/scale reference only. */
  shapeReferenceImage?: ImageInput;
  /** Same SKU from the side — temples, hinge, and wrap. */
  sideImage?: ImageInput;
  /** Optional top-only garment photo — replace shirt on the locked pose. */
  clothingImage?: ImageInput;
  /** True when the fashion still is grayscale — clothing pass must stay B&W. */
  lockGrayscale?: boolean;
  prompt: string;
};

export type CampaignProductShotRequest = AiImageGenerationRequest & {
  /** Original product packshot — frame authority (top-diagonal). */
  frameImage: ImageInput;
  /** Campaign scene + pose reference. */
  referenceImage: ImageInput;
  /**
   * When set, run pass 1: recolor lenses on the frame packshot only.
   * When omitted (e.g. orange), skip pass 1 and use frameImage as-is.
   */
  lensRecolorPrompt?: string;
  /** Pass 2: place the locked product into the campaign scene. */
  sceneCompositePrompt: string;
};

export type ImageReferenceRequest = AiImageGenerationRequest & {
  images: ImageInput[];
  prompt: string;
};

export type OnModelRequest = AiImageGenerationRequest & {
  images: ImageInput[];
  prompt: string;
};

export type FlatLayRequest = AiImageGenerationRequest & {
  images: ImageInput[];
  prompt: string;
};

export type ImageGenerationResult = {
  imageBuffer: Buffer;
  contentType: string;
};

/** @deprecated Prefer ImageGenerationResult */
export type TryOnResult = ImageGenerationResult;

export interface ImageGenerationProvider {
  generateTryOn(request: TryOnRequest): Promise<ImageGenerationResult>;
  generateStudioPortrait(
    request: StudioPortraitRequest,
  ): Promise<ImageGenerationResult>;
  generateReferenceTryOn(
    request: ReferenceTryOnRequest,
  ): Promise<ImageGenerationResult>;
  generateCampaignProductShot(
    request: CampaignProductShotRequest,
  ): Promise<ImageGenerationResult>;
  generateImageReference(
    request: ImageReferenceRequest,
  ): Promise<ImageGenerationResult>;
  generateOnModel(request: OnModelRequest): Promise<ImageGenerationResult>;
  generateFlatLay(request: FlatLayRequest): Promise<ImageGenerationResult>;
}

export type ImageInput = {
  data: Buffer;
  contentType: string;
  filename: string;
};

export type TryOnRequest = {
  modelImage: ImageInput;
  productImage: ImageInput;
  prompt: string;
};

export type StudioPortraitRequest = {
  /** Catalog look guide only — not the subject’s identity. */
  styleReferenceImage: ImageInput;
  /** One or more photos of the real person. */
  sourceImages: ImageInput[];
  prompt: string;
};

export type ReferenceTryOnRequest = {
  referenceImage: ImageInput;
  modelImage: ImageInput;
  productImage: ImageInput;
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
}

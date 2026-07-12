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
  sourceImage: ImageInput;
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
}

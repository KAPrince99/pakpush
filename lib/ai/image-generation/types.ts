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

export type TryOnResult = {
  imageBuffer: Buffer;
  contentType: string;
};

export interface ImageGenerationProvider {
  generateTryOn(request: TryOnRequest): Promise<TryOnResult>;
}

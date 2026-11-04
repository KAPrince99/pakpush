export const IMAGE_ORDINALS = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
] as const;

export type ImageReferencePromptImageRole =
  | "reference"
  | "model"
  | "topFront"
  | "topBack"
  | "bottomFront"
  | "bottomBack";

export type ImageReferencePromptImage = {
  role: ImageReferencePromptImageRole;
  url: string;
  filename: string;
  position: (typeof IMAGE_ORDINALS)[number];
};

export type ImageReferencePromptInput = {
  referenceImageUrl: string;
  modelImageUrl?: string | null;
  topFrontUrl?: string | null;
  topBackUrl?: string | null;
  bottomFrontUrl?: string | null;
  bottomBackUrl?: string | null;
};

export type ImageReferencePromptRequest = {
  images: ImageReferencePromptImage[];
  prompt: string;
};

export const IMAGE_FILES: Record<ImageReferencePromptImageRole, string> = {
  reference: "reference.jpg",
  model: "model.jpg",
  topFront: "top-front.jpg",
  topBack: "top-back.jpg",
  bottomFront: "bottom-front.jpg",
  bottomBack: "bottom-back.jpg",
};

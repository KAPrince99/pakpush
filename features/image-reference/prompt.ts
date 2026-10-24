import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

const IMAGE_ORDINALS = [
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

const IMAGE_FILES: Record<ImageReferencePromptImageRole, string> = {
  reference: "reference.jpg",
  model: "model.jpg",
  topFront: "top-front.jpg",
  topBack: "top-back.jpg",
  bottomFront: "bottom-front.jpg",
  bottomBack: "bottom-back.jpg",
};

export function toImageReferencePromptInput(
  generation: Pick<
    ImageReferenceGeneration,
    | "reference_image_url"
    | "model_image_url"
    | "top_front_url"
    | "top_back_url"
    | "bottom_front_url"
    | "bottom_back_url"
  >,
): ImageReferencePromptInput {
  if (!generation.reference_image_url) {
    throw new Error("A reference photo is required.");
  }

  if (!generation.top_front_url && !generation.bottom_front_url) {
    throw new Error("A confirmed top or bottom is required.");
  }

  return {
    referenceImageUrl: generation.reference_image_url,
    modelImageUrl: generation.model_image_url,
    topFrontUrl: generation.top_front_url,
    topBackUrl: generation.top_back_url,
    bottomFrontUrl: generation.bottom_front_url,
    bottomBackUrl: generation.bottom_back_url,
  };
}

export function listImageReferenceImages(
  input: ImageReferencePromptInput,
): ImageReferencePromptImage[] {
  const images: ImageReferencePromptImage[] = [
    {
      role: "reference",
      url: input.referenceImageUrl,
      filename: IMAGE_FILES.reference,
      position: IMAGE_ORDINALS[0],
    },
  ];

  const push = (role: ImageReferencePromptImageRole, url: string | null | undefined) => {
    if (!url) {
      return;
    }

    const position = IMAGE_ORDINALS[images.length];

    if (!position) {
      throw new Error("Too many images for the prompt.");
    }

    images.push({
      role,
      url,
      filename: IMAGE_FILES[role],
      position,
    });
  };

  push("model", input.modelImageUrl);
  push("topFront", input.topFrontUrl);
  push("topBack", input.topBackUrl);
  push("bottomFront", input.bottomFrontUrl);
  push("bottomBack", input.bottomBackUrl);

  return images;
}

function positionOf(
  images: ImageReferencePromptImage[],
  role: ImageReferencePromptImageRole,
): string | undefined {
  return images.find((image) => image.role === role)?.position;
}

function buildIdentitySentences(
  modelPosition: string | undefined,
): string[] {
  if (modelPosition) {
    return [
      `The ${modelPosition} image is the avatar identity only.`,
      "Transfer that person’s face, hair, likeness, and skin color onto the subject",
      "already posed in the first image, rendered in the first image’s color grade.",
      "SKIN COLOR comes from the chosen model, not from the person in the first",
      "image. Every visible area of skin in the output — face, neck, ears, arms,",
      "and hands — must match the model’s complexion. If a hand, wrist, or arm from",
      "the first image is still in the pose, recolor that skin to the model. Do not",
      "leave the first image’s skin tone on the body.",
      "Example: if the chosen model is Black, the face and the hands must both be",
      "that Black skin. Do not insert a Black face onto arms or hands that still",
      "match a lighter person from the first image.",
      "Keep the first image’s pose, expression energy, and scene while swapping",
      `identity. Do not copy the ${modelPosition} image’s crop, camera, clothes, or background.`,
    ];
  }

  return [
    "Keep the person already in the first image. Do not invent a different face,",
    "hair, body, identity, or skin color.",
  ];
}

function buildTopSentences(
  frontPosition: string | undefined,
  backPosition: string | undefined,
): string[] {
  if (!frontPosition) {
    return [
      "Keep the first image’s upper garment. Do not invent a new top, jacket, or",
      "shirt.",
    ];
  }

  return [
    `The ${frontPosition} image is the exact upper garment.`,
    "Change only the shirt, jacket, or dress bodice on the locked first-image pose",
    "to match that photo: same color, print, neckline, fabric, and cut. Do not",
    "invent a similar top. If that photo also shows a person, hanger, pants, or",
    "background, use only the garment and ignore everything else.",
    backPosition
      ? [
          `The ${backPosition} image is the back of that same top.`,
          "Use it for construction only — seams, print wrap, labels, and hem.",
          "Do not turn the camera to a back view. The output stays the first",
          "image’s angle.",
        ].join(" ")
      : "",
  ];
}

function buildBottomSentences(
  frontPosition: string | undefined,
  backPosition: string | undefined,
): string[] {
  if (!frontPosition) {
    return [
      "Keep the first image’s lower garment. Do not invent new pants, a skirt, or",
      "shorts.",
    ];
  }

  return [
    `The ${frontPosition} image is the exact lower garment.`,
    "Change only the pants, skirt, or shorts on the locked first-image pose to",
    "match that photo: same color, print, fabric, rise, and cut. Do not invent a",
    "similar bottom. If that photo also shows a person, hanger, a top, or",
    "background, use only the garment and ignore everything else.",
    backPosition
      ? [
          `The ${backPosition} image is the back of that same bottom.`,
          "Use it for construction only — seams, pockets, print wrap, and hem.",
          "Do not turn the camera to a back view. The output stays the first",
          "image’s angle.",
        ].join(" ")
      : "",
  ];
}

export function buildImageReferencePrompt(input: ImageReferencePromptInput): string {
  const images = listImageReferenceImages(input);
  const modelPosition = positionOf(images, "model");
  const topFrontPosition = positionOf(images, "topFront");
  const topBackPosition = positionOf(images, "topBack");
  const bottomFrontPosition = positionOf(images, "bottomFront");
  const bottomBackPosition = positionOf(images, "bottomBack");
  const personPhrase = modelPosition
    ? `the ${modelPosition} image’s identity`
    : "the person already in the first image";
  const complexionSource = modelPosition
    ? `the ${modelPosition} image`
    : "the first image";

  return [
    "Edit the first image. It is the locked fashion reference — treat it as the",
    "final photograph’s canvas. Preserve its exact composition: crop, camera",
    "distance, head angle, body pose, hand placement and finger positions, gaze",
    "direction, facial expression, background color and gradient, lighting",
    "direction, color grade, grain, and mood.",
    "Do not rebuild a new studio shot. Do not restage the person.",
    ...buildIdentitySentences(modelPosition),
    ...buildTopSentences(topFrontPosition, topBackPosition),
    ...buildBottomSentences(bottomFrontPosition, bottomBackPosition),
    "Keep jewelry, bags, shoes, and anything not replaced by a confirmed garment",
    "from the first image. Do not copy a person, hanger, or background out of a",
    "garment photo.",
    "Keep the subject fully clothed. Coverage must match or exceed the first image.",
    "Skin must look like a real photograph of a person, not an AI render or beauty",
    "filter. Keep natural pores, fine texture, and the complexion from",
    `${complexionSource}, including hands and any other visible skin.`,
    "Do not airbrush, plasticize, or over-smooth the skin.",
    "Output one photorealistic photo that looks like the first image, with",
    `${personPhrase}, wearing the confirmed garments, in the first image’s full`,
    "color and grade.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function buildImageReferenceRequest(
  input: ImageReferencePromptInput,
): ImageReferencePromptRequest {
  return {
    images: listImageReferenceImages(input),
    prompt: buildImageReferencePrompt(input),
  };
}

export function buildImageReferenceRequestFromGeneration(
  generation: Pick<
    ImageReferenceGeneration,
    | "reference_image_url"
    | "model_image_url"
    | "top_front_url"
    | "top_back_url"
    | "bottom_front_url"
    | "bottom_back_url"
  >,
): ImageReferencePromptRequest {
  return buildImageReferenceRequest(toImageReferencePromptInput(generation));
}

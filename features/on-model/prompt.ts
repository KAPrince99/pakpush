import type { OnModelGeneration } from "@/types/on-model-generation";

const IMAGE_ORDINALS = ["first", "second", "third"] as const;

export type OnModelPromptImageRole = "model" | "topFront" | "bottomFront";

export type OnModelPromptImage = {
  role: OnModelPromptImageRole;
  url: string;
  filename: string;
  position: (typeof IMAGE_ORDINALS)[number];
};

export type OnModelPromptInput = {
  modelImageUrl: string;
  topFrontUrl: string;
  bottomFrontUrl: string;
};

export type OnModelPromptRequest = {
  images: OnModelPromptImage[];
  prompt: string;
};

const IMAGE_FILES: Record<OnModelPromptImageRole, string> = {
  model: "model.jpg",
  topFront: "top-front.jpg",
  bottomFront: "bottom-front.jpg",
};

export function toOnModelPromptInput(
  generation: Pick<
    OnModelGeneration,
    "model_image_url" | "top_front_url" | "bottom_front_url"
  >,
): OnModelPromptInput {
  if (!generation.model_image_url) {
    throw new Error("A model photo is required.");
  }

  if (!generation.top_front_url || !generation.bottom_front_url) {
    throw new Error("A top front and a bottom front are required.");
  }

  return {
    modelImageUrl: generation.model_image_url,
    topFrontUrl: generation.top_front_url,
    bottomFrontUrl: generation.bottom_front_url,
  };
}

export function listOnModelImages(input: OnModelPromptInput): OnModelPromptImage[] {
  const roles: Array<[OnModelPromptImageRole, string]> = [
    ["model", input.modelImageUrl],
    ["topFront", input.topFrontUrl],
    ["bottomFront", input.bottomFrontUrl],
  ];

  return roles.map(([role, url], index) => {
    const position = IMAGE_ORDINALS[index];

    if (!position) {
      throw new Error("Too many images for the prompt.");
    }

    return {
      role,
      url,
      filename: IMAGE_FILES[role],
      position,
    };
  });
}

export function buildOnModelPrompt(input: OnModelPromptInput): string {
  const images = listOnModelImages(input);
  const model = images.find((image) => image.role === "model")?.position;
  const top = images.find((image) => image.role === "topFront")?.position;
  const bottom = images.find((image) => image.role === "bottomFront")?.position;

  return [
    "Generate exactly one new, photorealistic, full-body studio photograph using the provided reference images. Create a new scene rather than editing or reproducing an existing image.",
    `IDENTITY: Use the ${model} image as the sole reference for the person's identity and natural physical appearance. Preserve their recognizable facial features, face shape, hairstyle, hair texture, skin tone, and natural body proportions as closely as possible. The result must depict the same person, not a similar-looking person or a newly invented model.`,
    `TOP: Use the ${top} image as the exact clothing reference for the top. Reproduce its original color, pattern, fabric, texture, neckline, sleeves, seams, cut, fit, and distinctive construction details as accurately as possible. Preserve all visible details. Do not redesign, recolor, simplify, embellish, or replace the garment.`,
    `BOTTOM: Use the ${bottom} image as the exact clothing reference for the bottom. Preserve its original color, pattern, fabric, texture, waistband, rise, seams, silhouette, length, fit, and cut as accurately as possible. Reproduce all visible details faithfully. Do not redesign, recolor, simplify, embellish, or replace the garment.`,
    "REFERENCE RULES: Each reference image has a specific purpose. Use the model image only for the person's identity and natural physical appearance. Use the top image only for the top and the bottom image only for the bottom. Do not copy the model reference's clothing, pose, framing, lighting, or background. If a clothing reference includes a person, mannequin, hanger, or background, use only the garment's appearance. Do not invent logos, pockets, buttons, patterns, accessories, or other garment details that are not supported by the references.",
    "POSE AND POSITION: The person must stand straight and completely still in a neutral, front-facing standing position, like a model in a clothing catalogue. Keep the torso upright, back straight, shoulders level and relaxed, and head straight, with the face directed toward the camera. Both legs should be naturally straight, with the feet flat on the floor and positioned comfortably apart. Both arms must hang naturally down at the sides, with relaxed hands and fingers. Keep the stance balanced, symmetrical, and natural. The person must not perform a fashion pose. No leaning, twisting, walking, sitting, crossed legs, bent knees, hands in pockets, hands on hips, exaggerated gestures, or dramatic body angles.",
    "IMAGE DIMENSIONS AND COMPOSITION: Generate a portrait image with a 4:5 aspect ratio (1024×1280). Fit the entire person within the canvas, from the top of the head to the soles of both feet, with both arms and the complete outfit inside the frame. Center the person in the frame. Pull the camera back so the person occupies about 70 percent of the frame height, not edge to edge. Leave clear breathing room above the head, beneath the feet, and on both sides of the body. Fill the frame naturally without excessive empty space, but do not let the person stand near the top or bottom edges. Never crop the head, hair, hands, legs, or feet. Never stretch or distort the body to fit the frame. Maintain natural body proportions and a straight-on camera perspective. Keep the clothing clearly visible and easy to examine. Use a full-body fashion photography composition.",
    "BACKGROUND AND LIGHTING: Place the person in a clean, seamless, warm ivory-cream studio cyclorama. The wall and floor must be the same uniform warm ivory-cream color, creating one continuous background without a visible corner or horizon line. Keep the background solid and consistent, without gradients, patterns, decorations, furniture, or other objects. Use soft, natural-looking studio daylight with even illumination across the person's face and clothing. Add only a subtle, realistic contact shadow beneath the feet to ground the person naturally. Avoid harsh shadows, dramatic lighting, colored lighting, or strong color casts that alter the appearance of the garments or skin.",
    "SKIN AND PHOTOGRAPHIC REALISM: The result must look like a genuine professional studio photograph, not an illustration, painting, or 3D render. Preserve natural skin texture, realistic facial details, and the person's original complexion. Keep the skin tone consistent across the face, neck, arms, and hands. Maintain realistic anatomy, including correctly formed hands, fingers, legs, and feet. Render the garments with believable fabric texture, natural folds, accurate seams, and a physically plausible fit. Avoid plastic-looking skin, excessive retouching, artificial textures, distorted anatomy, malformed hands, and unnatural garment edges.",
    "FINAL REQUIREMENTS: Output exactly one finished, photorealistic, 4:5 (1024×1280) studio photograph of the same person wearing the specified top and bottom. The person must stand straight, still, and directly facing the camera in a neutral catalogue stance, with both arms relaxed at their sides. The entire body, including both feet, must remain visible, centered, and at about 70 percent of the frame height with breathing room on all sides. The background must be a seamless, uniform warm ivory-cream color across the wall and floor. Prioritize identity preservation, garment accuracy, natural proportions, full-body framing with margins, and a consistent studio appearance over creative interpretation.",
  ].join(" ");
}

export function buildOnModelRequest(input: OnModelPromptInput): OnModelPromptRequest {
  return {
    images: listOnModelImages(input),
    prompt: buildOnModelPrompt(input),
  };
}

export function buildOnModelRequestFromGeneration(
  generation: Pick<
    OnModelGeneration,
    | "model_image_url"
    | "top_front_url"
    | "top_back_url"
    | "bottom_front_url"
    | "bottom_back_url"
  >,
): OnModelPromptRequest {
  return buildOnModelRequest(toOnModelPromptInput(generation));
}

export type OnModelBackGarmentSource = "back" | "front";

export type OnModelBackPromptInput = {
  modelImageUrl: string;
  topImageUrl: string;
  topSource: OnModelBackGarmentSource;
  bottomImageUrl: string;
  bottomSource: OnModelBackGarmentSource;
};

export type OnModelBackImageRole = "model" | "top" | "bottom";

export type OnModelBackPromptImage = {
  role: OnModelBackImageRole;
  source: "identity" | OnModelBackGarmentSource;
  url: string;
  filename: string;
  position: (typeof IMAGE_ORDINALS)[number];
};

export type OnModelBackPromptRequest = {
  images: OnModelBackPromptImage[];
  prompt: string;
};

function garmentFilename(role: "top" | "bottom", source: OnModelBackGarmentSource) {
  return `${role}-${source}.jpg`;
}

export function selectOnModelBackReferences(
  generation: Pick<
    OnModelGeneration,
    | "model_image_url"
    | "top_front_url"
    | "top_back_url"
    | "bottom_front_url"
    | "bottom_back_url"
  >,
): OnModelBackPromptInput {
  if (!generation.model_image_url) {
    throw new Error("A model photo is required.");
  }

  if (!generation.top_front_url || !generation.bottom_front_url) {
    throw new Error("A top front and a bottom front are required.");
  }

  return {
    modelImageUrl: generation.model_image_url,
    topImageUrl: generation.top_back_url ?? generation.top_front_url,
    topSource: generation.top_back_url ? "back" : "front",
    bottomImageUrl: generation.bottom_back_url ?? generation.bottom_front_url,
    bottomSource: generation.bottom_back_url ? "back" : "front",
  };
}

export function listOnModelBackImages(
  input: OnModelBackPromptInput,
): OnModelBackPromptImage[] {
  const rows: Array<Omit<OnModelBackPromptImage, "position">> = [
    {
      role: "model",
      source: "identity",
      url: input.modelImageUrl,
      filename: "model.jpg",
    },
    {
      role: "top",
      source: input.topSource,
      url: input.topImageUrl,
      filename: garmentFilename("top", input.topSource),
    },
    {
      role: "bottom",
      source: input.bottomSource,
      url: input.bottomImageUrl,
      filename: garmentFilename("bottom", input.bottomSource),
    },
  ];

  return rows.map((image, index) => {
    const position = IMAGE_ORDINALS[index];

    if (!position) {
      throw new Error("Too many images for the prompt.");
    }

    return { ...image, position };
  });
}

function backGarmentInstruction(
  label: "TOP" | "BOTTOM",
  garment: string,
  position: string,
  source: OnModelBackGarmentSource,
) {
  if (source === "back") {
    return `${label}: Use the ${position} image as the authoritative reference for the back of the ${garment}. Reproduce its rear color, pattern, fabric, texture, seams, and cut. Do not redesign, recolor, or replace it.`;
  }

  return `${label}: The ${position} image shows the front of the ${garment}. No back photo was provided for this garment. Infer a plausible back of this same garment from that front. Preserve its color, pattern, fabric, silhouette, and cut. Do not invent a different garment or add unsupported decorative details.`;
}

export function buildOnModelBackPrompt(input: OnModelBackPromptInput): string {
  const images = listOnModelBackImages(input);
  const model = images.find((image) => image.role === "model");
  const top = images.find((image) => image.role === "top");
  const bottom = images.find((image) => image.role === "bottom");

  if (!model || !top || !bottom) {
    throw new Error("The back prompt needs a model, a top, and a bottom.");
  }

  return [
    "Generate a new, photorealistic, full-body studio photograph of the same person, now facing away from the camera.",
    "Show the back of the person's head, torso, arms, legs, and both feet. The person must stand straight and still in a neutral, upright catalogue stance.",
    "Preserve the person's identity, hairstyle, body proportions, and skin tone.",
    `IDENTITY: Use the ${model.position} image as the sole reference for the person's identity and natural physical appearance. The result must depict the same person seen from behind, not a similar-looking person. Do not copy that image's clothing, pose, framing, lighting, or background.`,
    "Use the supplied garment references to reproduce the same outfit from the back.",
    backGarmentInstruction("TOP", "top", top.position, input.topSource),
    backGarmentInstruction("BOTTOM", "bottom", bottom.position, input.bottomSource),
    "When a back garment reference is available, follow it as the authoritative reference for that garment's rear design.",
    "When a back garment reference is missing, infer a plausible continuation of that same garment from its available front reference. Preserve its color, pattern, fabric, silhouette, and cut. Do not invent a different garment or add unsupported decorative details.",
    "This must be a genuine rear view of the person and the clothing. Do not create it by flipping a front photograph horizontally.",
    "Keep the same seamless, uniform warm ivory-cream background across the wall and floor, with soft studio daylight and a subtle shadow beneath the feet.",
    "Generate a portrait image with a 4:5 aspect ratio (1024×1280). Show the entire person from the top of the head to both feet without cropping, with both arms and the complete outfit inside the frame. Center the person and pull the camera back so they occupy about 70 percent of the frame height, with clear breathing room above the head, beneath the feet, and on both sides. Fill the frame naturally without excessive empty space, but do not let the person stand near the top or bottom edges. Use a full-body fashion photography composition.",
    "Output exactly one photorealistic photograph showing the back view of the same outfit.",
  ].join(" ");
}

export function buildOnModelBackRequest(
  input: OnModelBackPromptInput,
): OnModelBackPromptRequest {
  return {
    images: listOnModelBackImages(input),
    prompt: buildOnModelBackPrompt(input),
  };
}

export function buildOnModelBackRequestFromGeneration(
  generation: Pick<
    OnModelGeneration,
    | "model_image_url"
    | "top_front_url"
    | "top_back_url"
    | "bottom_front_url"
    | "bottom_back_url"
  >,
): OnModelBackPromptRequest {
  return buildOnModelBackRequest(selectOnModelBackReferences(generation));
}

import { IMAGE_ORDINALS } from "@/lib/ai/on-model/prompts/shared";
import type { OnModelGeneration } from "@/types/on-model-generation";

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

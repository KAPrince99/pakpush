import { getOnModelBackgroundScene } from "@/features/on-model/background-scenes";
import { hasOnModelGenerationGarmentUrls } from "@/features/on-model/garment-ready";
import {
  DEFAULT_ON_MODEL_BACKGROUND_PRESET,
  formatStudioGenerationNote,
  getStudioBackgroundPreset,
  getStudioBackgroundPromptPhrase,
} from "@/features/studio-shell/generation-options";
import { IMAGE_ORDINALS } from "@/lib/ai/on-model/prompts/shared";
import type { OnModelGeneration } from "@/types/on-model-generation";

export type OnModelBackGarmentSource = "back" | "front";

export type OnModelBackPromptInput = {
  modelImageUrl: string;
  topImageUrl?: string | null;
  topSource?: OnModelBackGarmentSource | null;
  bottomImageUrl?: string | null;
  bottomSource?: OnModelBackGarmentSource | null;
};

export type OnModelBackImageRole = "model" | "top" | "bottom" | "background";

export type OnModelBackPromptImage = {
  role: OnModelBackImageRole;
  source: "identity" | OnModelBackGarmentSource | "scene";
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

  if (!hasOnModelGenerationGarmentUrls(generation)) {
    throw new Error("At least one garment photo is required.");
  }

  const topImageUrl = generation.top_back_url ?? generation.top_front_url;
  const bottomImageUrl =
    generation.bottom_back_url ?? generation.bottom_front_url;

  return {
    modelImageUrl: generation.model_image_url,
    ...(topImageUrl
      ? {
          topImageUrl,
          topSource: generation.top_back_url ? "back" : "front",
        }
      : {}),
    ...(bottomImageUrl
      ? {
          bottomImageUrl,
          bottomSource: generation.bottom_back_url ? "back" : "front",
        }
      : {}),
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
  ];

  if (input.topImageUrl && input.topSource) {
    rows.push({
      role: "top",
      source: input.topSource,
      url: input.topImageUrl,
      filename: garmentFilename("top", input.topSource),
    });
  }

  if (input.bottomImageUrl && input.bottomSource) {
    rows.push({
      role: "bottom",
      source: input.bottomSource,
      url: input.bottomImageUrl,
      filename: garmentFilename("bottom", input.bottomSource),
    });
  }

  if (rows.length < 2) {
    throw new Error("At least one garment photo is required.");
  }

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

function appendBackBackgroundSceneImage(
  images: OnModelBackPromptImage[],
  backgroundSceneId?: string | null,
): OnModelBackPromptImage[] {
  const scene = getOnModelBackgroundScene(backgroundSceneId);
  if (!scene) {
    return images;
  }

  const position = IMAGE_ORDINALS[images.length];
  if (!position) {
    throw new Error("Too many images for the prompt.");
  }

  return [
    ...images,
    {
      role: "background",
      source: "scene",
      url: scene.imageSrc,
      filename: "background.jpg",
      position,
    },
  ];
}

export function buildOnModelBackPrompt(
  input: OnModelBackPromptInput,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
    backgroundSceneId?: string | null;
  },
): string {
  const images = appendBackBackgroundSceneImage(
    listOnModelBackImages(input),
    options?.backgroundSceneId,
  );
  const model = images.find((image) => image.role === "model");
  const top = images.find((image) => image.role === "top");
  const bottom = images.find((image) => image.role === "bottom");
  const backgroundImage = images.find((image) => image.role === "background");

  if (!model) {
    throw new Error("The back prompt needs a model photo.");
  }

  const background = getStudioBackgroundPromptPhrase(
    getStudioBackgroundPreset(
      options?.backgroundPreset,
      DEFAULT_ON_MODEL_BACKGROUND_PRESET,
    ),
  );

  const garmentParts: string[] = [];
  if (top && input.topSource) {
    garmentParts.push(
      backGarmentInstruction("TOP", "top", top.position, input.topSource),
    );
  } else {
    garmentParts.push(
      "TOP: No top garment reference was provided. Dress the upper body in a plain, complementary top that does not compete with the provided bottom. Keep it simple, solid, and unbranded from behind.",
    );
  }
  if (bottom && input.bottomSource) {
    garmentParts.push(
      backGarmentInstruction(
        "BOTTOM",
        "bottom",
        bottom.position,
        input.bottomSource,
      ),
    );
  } else {
    garmentParts.push(
      "BOTTOM: No bottom garment reference was provided. Dress the lower body in a plain, complementary bottom that does not compete with the provided top. Keep it simple, solid, and unbranded from behind.",
    );
  }

  const backgroundLine = backgroundImage
    ? `Place the person inside the real environment shown in the ${backgroundImage.position} image. Match that scene's architecture, colors, materials, depth, and lighting. Do not invent a different location or replace it with a plain studio backdrop.`
    : `Keep the same seamless, uniform ${background} background across the wall and floor, with soft studio daylight and a subtle shadow beneath the feet.`;

  const parts = [
    backgroundImage
      ? "Generate a new, photorealistic, full-body photograph of the same person in the provided environment, now facing away from the camera."
      : "Generate a new, photorealistic, full-body studio photograph of the same person, now facing away from the camera.",
    "Show the back of the person's head, torso, arms, legs, and both feet. The person must stand straight and still in a neutral, upright catalogue stance.",
    "Preserve the person's identity, hairstyle, body proportions, and skin tone.",
    `IDENTITY: Use the ${model.position} image as the sole reference for the person's identity and natural physical appearance. The result must depict the same person seen from behind, not a similar-looking person. Do not copy that image's clothing, pose, framing, lighting, or background.`,
    "Use the supplied garment references to reproduce the same outfit from the back.",
    ...garmentParts,
    "When a back garment reference is available, follow it as the authoritative reference for that garment's rear design.",
    "When a back garment reference is missing, infer a plausible continuation of that same garment from its available front reference. Preserve its color, pattern, fabric, silhouette, and cut. Do not invent a different garment or add unsupported decorative details.",
    "This must be a genuine rear view of the person and the clothing. Do not create it by flipping a front photograph horizontally.",
    backgroundLine,
    "Generate a portrait image with a 4:5 aspect ratio (1024×1280). Show the entire person from the top of the head to both feet without cropping, with both arms and the complete outfit inside the frame. Center the person and pull the camera back so they occupy about 70 percent of the frame height, with clear breathing room above the head, beneath the feet, and on both sides. Fill the frame naturally without excessive empty space, but do not let the person stand near the top or bottom edges. Use a full-body fashion photography composition.",
    "Output exactly one photorealistic photograph showing the back view of the same outfit.",
  ];
  const note = formatStudioGenerationNote(options?.generationNote);
  if (note) {
    parts.push(note);
  }
  return parts.join(" ");
}

export function buildOnModelBackRequest(
  input: OnModelBackPromptInput,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
    backgroundSceneId?: string | null;
  },
): OnModelBackPromptRequest {
  return {
    images: appendBackBackgroundSceneImage(
      listOnModelBackImages(input),
      options?.backgroundSceneId,
    ),
    prompt: buildOnModelBackPrompt(input, options),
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
  > & {
    generation_note?: string | null;
    background_preset?: string | null;
    background_scene_id?: string | null;
  },
): OnModelBackPromptRequest {
  return buildOnModelBackRequest(selectOnModelBackReferences(generation), {
    generationNote: generation.generation_note,
    backgroundPreset: generation.background_preset,
    backgroundSceneId: generation.background_scene_id,
  });
}

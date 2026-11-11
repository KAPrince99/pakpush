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

export type OnModelPromptImageRole =
  | "model"
  | "topFront"
  | "topBack"
  | "bottomFront"
  | "bottomBack"
  | "background";

export type OnModelPromptImage = {
  role: OnModelPromptImageRole;
  url: string;
  filename: string;
  position: (typeof IMAGE_ORDINALS)[number];
};

export type OnModelPromptInput = {
  modelImageUrl: string;
  topFrontUrl?: string | null;
  topBackUrl?: string | null;
  bottomFrontUrl?: string | null;
  bottomBackUrl?: string | null;
};

export type OnModelPromptRequest = {
  images: OnModelPromptImage[];
  prompt: string;
};

const IMAGE_FILES: Record<OnModelPromptImageRole, string> = {
  model: "model.jpg",
  topFront: "top-front.jpg",
  topBack: "top-back.jpg",
  bottomFront: "bottom-front.jpg",
  bottomBack: "bottom-back.jpg",
  background: "background.jpg",
};

function appendBackgroundSceneImage(
  images: OnModelPromptImage[],
  backgroundSceneId?: string | null,
): OnModelPromptImage[] {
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
      url: scene.imageSrc,
      filename: IMAGE_FILES.background,
      position,
    },
  ];
}

type GarmentKind = "top" | "bottom";

function pickGarmentRole(
  kind: GarmentKind,
  frontUrl?: string | null,
  backUrl?: string | null,
): OnModelPromptImageRole | null {
  if (frontUrl) {
    return kind === "top" ? "topFront" : "bottomFront";
  }
  if (backUrl) {
    return kind === "top" ? "topBack" : "bottomBack";
  }
  return null;
}

function garmentUrl(
  input: OnModelPromptInput,
  role: Exclude<OnModelPromptImageRole, "model" | "background">,
) {
  switch (role) {
    case "topFront":
      return input.topFrontUrl;
    case "topBack":
      return input.topBackUrl;
    case "bottomFront":
      return input.bottomFrontUrl;
    case "bottomBack":
      return input.bottomBackUrl;
  }
}

export function toOnModelPromptInput(
  generation: Pick<
    OnModelGeneration,
    | "model_image_url"
    | "top_front_url"
    | "top_back_url"
    | "bottom_front_url"
    | "bottom_back_url"
  >,
): OnModelPromptInput {
  if (!generation.model_image_url) {
    throw new Error("A model photo is required.");
  }

  if (!hasOnModelGenerationGarmentUrls(generation)) {
    throw new Error("At least one garment photo is required.");
  }

  return {
    modelImageUrl: generation.model_image_url,
    topFrontUrl: generation.top_front_url,
    topBackUrl: generation.top_back_url,
    bottomFrontUrl: generation.bottom_front_url,
    bottomBackUrl: generation.bottom_back_url,
  };
}

export function listOnModelImages(input: OnModelPromptInput): OnModelPromptImage[] {
  type GarmentRole = Exclude<OnModelPromptImageRole, "model" | "background">;
  const garmentRoles = [
    pickGarmentRole("top", input.topFrontUrl, input.topBackUrl),
    pickGarmentRole("bottom", input.bottomFrontUrl, input.bottomBackUrl),
  ].filter((role): role is GarmentRole => Boolean(role));

  if (garmentRoles.length === 0) {
    throw new Error("At least one garment photo is required.");
  }

  const roles: Array<[OnModelPromptImageRole, string]> = [
    ["model", input.modelImageUrl],
    ...garmentRoles.map((role) => {
      const url = garmentUrl(input, role);
      if (!url) {
        throw new Error("At least one garment photo is required.");
      }
      return [role, url] as [OnModelPromptImageRole, string];
    }),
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

function topInstruction(position: string, fromBack: boolean) {
  if (fromBack) {
    return `TOP: The ${position} image shows the back of the top. No front photo was provided for this garment. Infer a plausible front of this same garment from that back. Preserve its color, pattern, fabric, silhouette, and cut. Do not invent a different garment or add unsupported decorative details.`;
  }

  return `TOP: Use the ${position} image as the exact clothing reference for the top. Reproduce its original color, pattern, fabric, texture, neckline, sleeves, seams, cut, fit, and distinctive construction details as accurately as possible. Preserve all visible details. Do not redesign, recolor, simplify, embellish, or replace the garment.`;
}

function bottomInstruction(position: string, fromBack: boolean) {
  if (fromBack) {
    return `BOTTOM: The ${position} image shows the back of the bottom. No front photo was provided for this garment. Infer a plausible front of this same garment from that back. Preserve its color, pattern, fabric, silhouette, and cut. Do not invent a different garment or add unsupported decorative details.`;
  }

  return `BOTTOM: Use the ${position} image as the exact clothing reference for the bottom. Preserve its original color, pattern, fabric, texture, waistband, rise, seams, silhouette, length, fit, and cut as accurately as possible. Reproduce all visible details faithfully. Do not redesign, recolor, simplify, embellish, or replace the garment.`;
}

export function buildOnModelPrompt(
  input: OnModelPromptInput,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
    backgroundSceneId?: string | null;
  },
): string {
  const images = appendBackgroundSceneImage(
    listOnModelImages(input),
    options?.backgroundSceneId,
  );
  const model = images.find((image) => image.role === "model")?.position;
  const topImage = images.find(
    (image) => image.role === "topFront" || image.role === "topBack",
  );
  const bottomImage = images.find(
    (image) => image.role === "bottomFront" || image.role === "bottomBack",
  );
  const backgroundImage = images.find((image) => image.role === "background");
  const background = getStudioBackgroundPromptPhrase(
    getStudioBackgroundPreset(
      options?.backgroundPreset,
      DEFAULT_ON_MODEL_BACKGROUND_PRESET,
    ),
  );

  const garmentParts: string[] = [];
  if (topImage) {
    garmentParts.push(
      topInstruction(topImage.position, topImage.role === "topBack"),
    );
  } else {
    garmentParts.push(
      "TOP: No top garment reference was provided. Dress the upper body in a plain, complementary top that does not compete with the provided bottom. Keep it simple, solid, and unbranded.",
    );
  }
  if (bottomImage) {
    garmentParts.push(
      bottomInstruction(bottomImage.position, bottomImage.role === "bottomBack"),
    );
  } else {
    garmentParts.push(
      "BOTTOM: No bottom garment reference was provided. Dress the lower body in a plain, complementary bottom that does not compete with the provided top. Keep it simple, solid, and unbranded.",
    );
  }

  const referenceRules = backgroundImage
    ? `REFERENCE RULES: Each reference image has a specific purpose. Use the model image only for the person's identity and natural physical appearance. Use each clothing image only for that garment. Use the ${backgroundImage.position} image only as the environment/background reference. Do not copy the model reference's clothing, pose, framing, lighting, or background. If a clothing reference includes a person, mannequin, hanger, or background, use only the garment's appearance. Do not invent logos, pockets, buttons, patterns, accessories, or other garment details that are not supported by the references.`
    : "REFERENCE RULES: Each reference image has a specific purpose. Use the model image only for the person's identity and natural physical appearance. Use each clothing image only for that garment. Do not copy the model reference's clothing, pose, framing, lighting, or background. If a clothing reference includes a person, mannequin, hanger, or background, use only the garment's appearance. Do not invent logos, pockets, buttons, patterns, accessories, or other garment details that are not supported by the references.";

  const backgroundAndLighting = backgroundImage
    ? `BACKGROUND AND LIGHTING: Place the person inside the real environment shown in the ${backgroundImage.position} image. Match that scene's architecture, colors, materials, depth, and lighting as closely as possible. Do not invent a different location or replace the scene with a plain studio backdrop. Keep the person naturally grounded in the scene with realistic contact shadows. Preserve garment and skin color accuracy despite scene lighting.`
    : `BACKGROUND AND LIGHTING: Place the person in a clean, seamless, ${background} studio cyclorama. The wall and floor must be the same uniform ${background} color, creating one continuous background without a visible corner or horizon line. Keep the background solid and consistent, without gradients, patterns, decorations, furniture, or other objects. Use soft, natural-looking studio daylight with even illumination across the person's face and clothing. Add only a subtle, realistic contact shadow beneath the feet to ground the person naturally. Avoid harsh shadows, dramatic lighting, colored lighting, or strong color casts that alter the appearance of the garments or skin.`;

  const finalRequirements = backgroundImage
    ? `FINAL REQUIREMENTS: Output exactly one finished, photorealistic, 4:5 (1024×1280) photograph of the same person wearing the specified outfit inside the provided real-life background scene. The person must stand straight, still, and directly facing the camera in a neutral catalogue stance, with both arms relaxed at their sides. The entire body, including both feet, must remain visible, centered, and at about 70 percent of the frame height with breathing room on all sides. Prioritize identity preservation, garment accuracy, natural proportions, full-body framing with margins, and faithful use of the background reference over creative reinterpretation of the location.`
    : `FINAL REQUIREMENTS: Output exactly one finished, photorealistic, 4:5 (1024×1280) studio photograph of the same person wearing the specified outfit. The person must stand straight, still, and directly facing the camera in a neutral catalogue stance, with both arms relaxed at their sides. The entire body, including both feet, must remain visible, centered, and at about 70 percent of the frame height with breathing room on all sides. The background must be a seamless, uniform ${background} color across the wall and floor. Prioritize identity preservation, garment accuracy, natural proportions, full-body framing with margins, and a consistent studio appearance over creative interpretation.`;

  const parts = [
    backgroundImage
      ? "Generate exactly one new, photorealistic, full-body fashion photograph using the provided reference images. Create a new photograph of the person in the provided environment rather than editing or reproducing an existing image."
      : "Generate exactly one new, photorealistic, full-body studio photograph using the provided reference images. Create a new scene rather than editing or reproducing an existing image.",
    `IDENTITY: Use the ${model} image as the sole reference for the person's identity and natural physical appearance. Preserve their recognizable facial features, face shape, hairstyle, hair texture, skin tone, and natural body proportions as closely as possible. The result must depict the same person, not a similar-looking person or a newly invented model.`,
    ...garmentParts,
    referenceRules,
    "POSE AND POSITION: The person must stand straight and completely still in a neutral, front-facing standing position, like a model in a clothing catalogue. Keep the torso upright, back straight, shoulders level and relaxed, and head straight, with the face directed toward the camera. Both legs should be naturally straight, with the feet flat on the floor and positioned comfortably apart. Both arms must hang naturally down at the sides, with relaxed hands and fingers. Keep the stance balanced, symmetrical, and natural. The person must not perform a fashion pose. No leaning, twisting, walking, sitting, crossed legs, bent knees, hands in pockets, hands on hips, exaggerated gestures, or dramatic body angles.",
    "IMAGE DIMENSIONS AND COMPOSITION: Generate a portrait image with a 4:5 aspect ratio (1024×1280). Fit the entire person within the canvas, from the top of the head to the soles of both feet, with both arms and the complete outfit inside the frame. Center the person in the frame. Pull the camera back so the person occupies about 70 percent of the frame height, not edge to edge. Leave clear breathing room above the head, beneath the feet, and on both sides of the body. Fill the frame naturally without excessive empty space, but do not let the person stand near the top or bottom edges. Never crop the head, hair, hands, legs, or feet. Never stretch or distort the body to fit the frame. Maintain natural body proportions and a straight-on camera perspective. Keep the clothing clearly visible and easy to examine. Use a full-body fashion photography composition.",
    backgroundAndLighting,
    "SKIN AND PHOTOGRAPHIC REALISM: The result must look like a genuine professional photograph, not an illustration, painting, or 3D render. Preserve natural skin texture, realistic facial details, and the person's original complexion. Keep the skin tone consistent across the face, neck, arms, and hands. Maintain realistic anatomy, including correctly formed hands, fingers, legs, and feet. Render the garments with believable fabric texture, natural folds, accurate seams, and a physically plausible fit. Avoid plastic-looking skin, excessive retouching, artificial textures, distorted anatomy, malformed hands, and unnatural garment edges.",
    finalRequirements,
  ];
  const note = formatStudioGenerationNote(options?.generationNote);
  if (note) {
    parts.push(note);
  }
  return parts.join(" ");
}

export function buildOnModelRequest(
  input: OnModelPromptInput,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
    backgroundSceneId?: string | null;
  },
): OnModelPromptRequest {
  return {
    images: appendBackgroundSceneImage(
      listOnModelImages(input),
      options?.backgroundSceneId,
    ),
    prompt: buildOnModelPrompt(input, options),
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
  > & {
    generation_note?: string | null;
    background_preset?: string | null;
    background_scene_id?: string | null;
  },
): OnModelPromptRequest {
  return buildOnModelRequest(toOnModelPromptInput(generation), {
    generationNote: generation.generation_note,
    backgroundPreset: generation.background_preset,
    backgroundSceneId: generation.background_scene_id,
  });
}

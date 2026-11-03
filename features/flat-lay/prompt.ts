const IMAGE_ORDINALS = ["first", "second", "third", "fourth"] as const;

export type FlatLayPromptImageRole =
  | "topFront"
  | "topBack"
  | "bottomFront"
  | "bottomBack";

export type FlatLayPromptImage = {
  role: FlatLayPromptImageRole;
  url: string;
  filename: string;
  position: (typeof IMAGE_ORDINALS)[number];
};

export type FlatLayPromptInput = {
  topFrontUrl: string;
  topBackUrl?: string | null;
  bottomFrontUrl?: string | null;
  bottomBackUrl?: string | null;
};

export type FlatLayPromptRequest = {
  images: FlatLayPromptImage[];
  prompt: string;
};

const IMAGE_FILES: Record<FlatLayPromptImageRole, string> = {
  topFront: "top-front.jpg",
  topBack: "top-back.jpg",
  bottomFront: "bottom-front.jpg",
  bottomBack: "bottom-back.jpg",
};

export function toFlatLayPromptInput(generation: {
  top_front_url: string | null;
  top_back_url?: string | null;
  bottom_front_url?: string | null;
  bottom_back_url?: string | null;
}): FlatLayPromptInput {
  if (!generation.top_front_url) {
    throw new Error("A top front is required.");
  }

  return {
    topFrontUrl: generation.top_front_url,
    topBackUrl: generation.top_back_url,
    bottomFrontUrl: generation.bottom_front_url,
    bottomBackUrl: generation.bottom_back_url,
  };
}

export function listFlatLayImages(input: FlatLayPromptInput): FlatLayPromptImage[] {
  const images: FlatLayPromptImage[] = [
    {
      role: "topFront",
      url: input.topFrontUrl,
      filename: IMAGE_FILES.topFront,
      position: IMAGE_ORDINALS[0],
    },
  ];

  const push = (role: FlatLayPromptImageRole, url: string | null | undefined) => {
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

  push("topBack", input.topBackUrl);
  push("bottomFront", input.bottomFrontUrl);
  push("bottomBack", input.bottomBackUrl);

  return images;
}

export function buildFlatLayPrompt(_input: FlatLayPromptInput): string {
  return [
    "Transform the provided clothing product image into a premium, front-facing flat-lay product photograph for an online fashion store.",
    "Use the first image as the exact garment reference. Preserve the exact garment shown, including its original color, silhouette, proportions, fabric, stitching, buttons, zippers, pockets, collar, cuffs, patterns, brand logos, labels, tags, printed or embroidered text, and all distinctive design details.",
    "Keep every logo, brand mark, neck label, and garment text exactly as shown on the product. Do not omit, blur, simplify, or rewrite them.",
    "If the reference includes a person, mannequin, hanger, or background, use only the garment's appearance.",
    "Do not copy a crooked, crumpled, or casually folded pose from the reference. Restyle the garment into a standard catalog flat-lay pose.",
    "Lay the front body panel flat, centered, and straight, with a straight horizontal hem and a neat collar.",
    "Extend both sleeves symmetrically out to the sides, angled slightly downward, with matching length and angle on left and right.",
    "Keep the sleeves straightened and open away from the torso. Do not tuck, fold, or curl the sleeves into the body.",
    "Smooth the front body panel over the inner sleeve edges so the sleeves emerge from under the front, like a classic e-commerce flat lay.",
    "Make the garment look well straightened and pressed, with clean edges and minimal casual wrinkles, while keeping realistic fabric texture.",
    "Place the complete garment clearly centered in the portrait frame at a medium product scale, about 55 percent of the frame height.",
    "Keep equal white margins on all four sides. The left and right margins must match each other, and the top and bottom margins must match each other.",
    "Do not make the garment fill the frame or touch the edges. Leave clear breathing room above the collar, below the hem, and beside both sleeve cuffs so the product feels centered, not oversized.",
    "Use a pure white studio background, soft even lighting, and a subtle natural contact shadow under the garment.",
    "Remove the original background and any distracting objects. Do not add a person, mannequin, hanger, accessories, or any text, logo, or watermark that is not already on the garment.",
    "Do not redesign, recolor, embellish, or invent details for the garment.",
    "The result must look like an authentic, professionally photographed fashion product image.",
  ].join(" ");
}

export function buildFlatLayRequest(input: FlatLayPromptInput): FlatLayPromptRequest {
  return {
    images: listFlatLayImages(input),
    prompt: buildFlatLayPrompt(input),
  };
}

export function buildFlatLayRequestFromGeneration(generation: {
  top_front_url: string | null;
  top_back_url?: string | null;
  bottom_front_url?: string | null;
  bottom_back_url?: string | null;
}): FlatLayPromptRequest {
  return buildFlatLayRequest(toFlatLayPromptInput(generation));
}

import { formatStudioGenerationNote } from "@/features/studio-shell/generation-options";
import { parseFlatLayMultiProductDetection } from "@/lib/ai/flat-lay/detection-from-generation";
import {
  buildCombinedFlatLayPrompt,
  buildProductFidelityInstructions,
  buildStudioInstructions,
  getPresentationInstructions,
} from "@/lib/ai/flat-lay/prompts/presentation";
import {
  FALLBACK_FLAT_LAY_PRODUCT_DETECTION,
  flatLayClothingSubtypeSchema,
  flatLayProductCategorySchema,
  type FlatLayMultiProductDetection,
  type FlatLayProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";
import type { FlatLayOutputMode } from "@/types/flat-lay-generation";

const IMAGE_ORDINALS = ["first", "second", "third", "fourth"] as const;

export type FlatLayPromptImageRole =
  | "topFront"
  | "topBack"
  | "bottomFront"
  | "bottomBack"
  | "product1"
  | "product2"
  | "product3"
  | "product4";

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
  topFront: "product.jpg",
  topBack: "product-extra-1.jpg",
  bottomFront: "product-extra-2.jpg",
  bottomBack: "product-extra-3.jpg",
  product1: "product-1.jpg",
  product2: "product-2.jpg",
  product3: "product-3.jpg",
  product4: "product-4.jpg",
};

const PRODUCT_ROLES = [
  "product1",
  "product2",
  "product3",
  "product4",
] as const satisfies ReadonlyArray<FlatLayPromptImageRole>;

export function toFlatLayPromptInput(generation: {
  top_front_url: string | null;
  top_back_url?: string | null;
  bottom_front_url?: string | null;
  bottom_back_url?: string | null;
}): FlatLayPromptInput {
  if (!generation.top_front_url) {
    throw new Error("A product image is required.");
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

/** Ordered product fronts for combined / multi-product prompts (1–4). */
export function listFlatLayProductImages(
  productImageUrls: string[],
): FlatLayPromptImage[] {
  if (productImageUrls.length < 1 || productImageUrls.length > PRODUCT_ROLES.length) {
    throw new Error("Flat Lay needs between 1 and 4 product images.");
  }

  return productImageUrls.map((url, index) => {
    const role = PRODUCT_ROLES[index];
    const position = IMAGE_ORDINALS[index];

    if (!role || !position || !url.trim()) {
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

export {
  buildCombinedFlatLayPrompt,
  buildProductFidelityInstructions,
  buildStudioInstructions,
  getPresentationInstructions,
} from "@/lib/ai/flat-lay/prompts/presentation";

export function buildFlatLayPrompt(
  detection: FlatLayProductDetection,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
  },
): string {
  const parts = [
    buildProductFidelityInstructions(detection),
    getPresentationInstructions(detection),
    buildStudioInstructions(options?.backgroundPreset),
  ];
  const note = formatStudioGenerationNote(options?.generationNote);
  if (note) {
    parts.push(note);
  }
  return parts.join(" ");
}

export function detectionFromGeneration(generation: {
  product_category?: string | null;
  product_type?: string | null;
  recommended_presentation?: string | null;
  detection_confidence?: number | null;
  detection_json?: Record<string, unknown> | null;
}): FlatLayProductDetection {
  const categoryResult = flatLayProductCategorySchema.safeParse(
    generation.product_category,
  );

  if (!categoryResult.success) {
    return FALLBACK_FLAT_LAY_PRODUCT_DETECTION;
  }

  const category = categoryResult.data;
  const confidence =
    typeof generation.detection_confidence === "number"
      ? generation.detection_confidence
      : FALLBACK_FLAT_LAY_PRODUCT_DETECTION.confidence;
  const productType =
    generation.product_type?.trim() ||
    FALLBACK_FLAT_LAY_PRODUCT_DETECTION.productType;
  const recommendedPresentation =
    generation.recommended_presentation?.trim() ||
    FALLBACK_FLAT_LAY_PRODUCT_DETECTION.recommendedPresentation;

  if (category === "clothing") {
    const fromJson = flatLayClothingSubtypeSchema.safeParse(
      generation.detection_json?.clothingSubtype,
    );
    return {
      category: "clothing",
      clothingSubtype: fromJson.success ? fromJson.data : "other_clothing",
      productType,
      recommendedPresentation,
      confidence,
    };
  }

  return {
    category,
    productType,
    recommendedPresentation,
    confidence,
  };
}

export function buildFlatLayRequest(
  input: FlatLayPromptInput,
  detection: FlatLayProductDetection = FALLBACK_FLAT_LAY_PRODUCT_DETECTION,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
  },
): FlatLayPromptRequest {
  return {
    images: listFlatLayImages(input),
    prompt: buildFlatLayPrompt(detection, options),
  };
}

export function buildCombinedFlatLayRequest(
  productImageUrls: string[],
  multi: FlatLayMultiProductDetection,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
  },
): FlatLayPromptRequest {
  return {
    images: listFlatLayProductImages(productImageUrls),
    prompt: buildCombinedFlatLayPrompt(
      multi.products,
      multi.compositionType,
      options,
    ),
  };
}

type FlatLayRequestGeneration = {
  top_front_url: string | null;
  top_back_url?: string | null;
  bottom_front_url?: string | null;
  bottom_back_url?: string | null;
  product_image_urls?: string[] | null;
  output_mode?: FlatLayOutputMode | null;
  product_category?: string | null;
  product_type?: string | null;
  recommended_presentation?: string | null;
  detection_confidence?: number | null;
  detection_json?: Record<string, unknown> | null;
  generation_note?: string | null;
  background_preset?: string | null;
};

function resolveProductImageUrls(
  generation: FlatLayRequestGeneration,
): string[] | null {
  const fromColumn = generation.product_image_urls?.filter(
    (url): url is string => Boolean(url?.trim()),
  );

  if (fromColumn && fromColumn.length > 0) {
    return fromColumn;
  }

  return null;
}

export function buildFlatLayRequestFromGeneration(
  generation: FlatLayRequestGeneration,
): FlatLayPromptRequest {
  const outputMode = generation.output_mode ?? "single";
  const multi = parseFlatLayMultiProductDetection(generation.detection_json);
  const productUrls = resolveProductImageUrls(generation);
  const options = {
    generationNote: generation.generation_note,
    backgroundPreset: generation.background_preset,
  };

  if (
    outputMode === "combined" &&
    multi &&
    productUrls &&
    productUrls.length >= 2
  ) {
    return buildCombinedFlatLayRequest(productUrls, multi, options);
  }

  return buildFlatLayRequest(
    toFlatLayPromptInput(generation),
    detectionFromGeneration(generation),
    options,
  );
}

import type { LibraryItem } from "@/features/library/types";
import { getModelById } from "@/features/models/catalog";
import {
  CUSTOM_PRODUCT_NAME,
  CUSTOM_PRODUCT_REF,
  getProductById,
} from "@/features/products/catalog";
import type { ModelSource } from "@/types/generation";

export function getLibraryItemKey(item: Pick<LibraryItem, "kind" | "id">) {
  return `${item.kind}:${item.id}`;
}

type ProductRefLike = {
  productRef: string;
  productImageUrl?: string | null;
};

type ModelRefLike = {
  modelSource: ModelSource;
  modelRef: string;
  modelImageUrl: string;
};

export function getGenerationProductName(generation: ProductRefLike): string {
  if (generation.productRef === CUSTOM_PRODUCT_REF) {
    return CUSTOM_PRODUCT_NAME;
  }

  return getProductById(generation.productRef)?.name ?? "Product";
}

type CampaignProductLike = ProductRefLike & {
  productName: string | null;
  productImageUrl: string;
};

export function getCampaignProductName(generation: CampaignProductLike): string {
  if (generation.productRef === CUSTOM_PRODUCT_REF) {
    return generation.productName ?? CUSTOM_PRODUCT_NAME;
  }

  return (
    generation.productName ??
    getProductById(generation.productRef)?.name ??
    "Product"
  );
}

export function getCampaignProductImage(
  generation: CampaignProductLike,
): string {
  if (generation.productRef === CUSTOM_PRODUCT_REF) {
    return generation.productImageUrl;
  }

  return (
    getProductById(generation.productRef)?.imageUrl ??
    generation.productImageUrl
  );
}

export function getGenerationModelName(generation: ModelRefLike): string {
  if (generation.modelSource === "upload") {
    return "Custom model";
  }

  return getModelById(generation.modelRef)?.name ?? "Your model";
}

export function getGenerationModelImage(
  generation: ModelRefLike,
): string | null {
  if (generation.modelSource === "upload") {
    return generation.modelImageUrl;
  }

  return (
    getModelById(generation.modelRef)?.imageUrl ?? generation.modelImageUrl
  );
}

export function getGenerationProductImage(
  generation: ProductRefLike,
): string | null {
  return (
    generation.productImageUrl ??
    getProductById(generation.productRef)?.imageUrl ??
    null
  );
}

type OptionalModelRefLike = {
  modelSource: ModelSource | null;
  modelRef: string | null;
  modelImageUrl: string | null;
};

export function getOptionalGenerationModelName(
  generation: OptionalModelRefLike,
): string | null {
  if (
    !generation.modelSource ||
    !generation.modelRef ||
    !generation.modelImageUrl
  ) {
    return null;
  }

  return getGenerationModelName({
    modelSource: generation.modelSource,
    modelRef: generation.modelRef,
    modelImageUrl: generation.modelImageUrl,
  });
}

export function getOptionalGenerationModelImage(
  generation: OptionalModelRefLike,
): string | null {
  if (
    !generation.modelSource ||
    !generation.modelRef ||
    !generation.modelImageUrl
  ) {
    return null;
  }

  return getGenerationModelImage({
    modelSource: generation.modelSource,
    modelRef: generation.modelRef,
    modelImageUrl: generation.modelImageUrl,
  });
}

export function getImageReferenceGarmentSummary(generation: {
  topFrontUrl: string | null;
  bottomFrontUrl: string | null;
}): string {
  const parts: string[] = [];

  if (generation.topFrontUrl) {
    parts.push("Top");
  }

  if (generation.bottomFrontUrl) {
    parts.push("Bottom");
  }

  return parts.join(" \u00b7 ");
}

/** Card subtitle fragment for Flat Lay product count / output mode. */
export function getFlatLayLibrarySummary(
  generation: {
    outputMode: "single" | "separate" | "combined";
    productImageUrls: string[] | null;
    topFrontUrl: string | null;
    bottomFrontUrl: string | null;
  },
  batchSize = 1,
): string {
  if (generation.outputMode === "separate" && batchSize > 1) {
    return `${batchSize} products \u00b7 Separate`;
  }

  if (generation.outputMode === "combined") {
    const count =
      generation.productImageUrls?.length &&
      generation.productImageUrls.length > 0
        ? generation.productImageUrls.length
        : null;
    return count ? `${count} products \u00b7 Combined` : "Combined";
  }

  return "1 product";
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatGenerationDate(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return dateFormatter.format(date);
}

export function buildDownloadFilename(label: string, url: string): string {
  const extension = url.split("?")[0].split(".").pop() || "webp";
  const slug =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "generation";

  return `pakpush-${slug}.${extension}`;
}

export function getLibraryDownloadFiles(
  item: LibraryItem,
): { url: string; filename: string }[] {
  const files: { url: string; filename: string }[] = [];

  if (item.outputUrl) {
    files.push({
      url: item.outputUrl,
      filename: buildDownloadFilename(item.kind, item.outputUrl),
    });
  }

  if (item.kind === "on-model" && item.generation.outputBackUrl) {
    files.push({
      url: item.generation.outputBackUrl,
      filename: buildDownloadFilename(
        "on-model-back",
        item.generation.outputBackUrl,
      ),
    });
  }

  return files;
}

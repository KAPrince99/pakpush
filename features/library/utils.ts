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
  product_ref: string;
  product_image_url?: string | null;
};

type ModelRefLike = {
  model_source: ModelSource;
  model_ref: string;
  model_image_url: string;
};

export function getGenerationProductName(generation: ProductRefLike): string {
  if (generation.product_ref === CUSTOM_PRODUCT_REF) {
    return CUSTOM_PRODUCT_NAME;
  }

  return getProductById(generation.product_ref)?.name ?? "Product";
}

type CampaignProductLike = ProductRefLike & {
  product_name: string | null;
  product_image_url: string;
};

export function getCampaignProductName(generation: CampaignProductLike): string {
  if (generation.product_ref === CUSTOM_PRODUCT_REF) {
    return generation.product_name ?? CUSTOM_PRODUCT_NAME;
  }

  return (
    generation.product_name ??
    getProductById(generation.product_ref)?.name ??
    "Product"
  );
}

export function getCampaignProductImage(
  generation: CampaignProductLike,
): string {
  if (generation.product_ref === CUSTOM_PRODUCT_REF) {
    return generation.product_image_url;
  }

  return (
    getProductById(generation.product_ref)?.imageUrl ??
    generation.product_image_url
  );
}

export function getGenerationModelName(generation: ModelRefLike): string {
  if (generation.model_source === "upload") {
    return "Custom model";
  }

  return getModelById(generation.model_ref)?.name ?? "Your model";
}

export function getGenerationModelImage(
  generation: ModelRefLike,
): string | null {
  if (generation.model_source === "upload") {
    return generation.model_image_url;
  }

  return (
    getModelById(generation.model_ref)?.imageUrl ?? generation.model_image_url
  );
}

export function getGenerationProductImage(
  generation: ProductRefLike,
): string | null {
  return (
    generation.product_image_url ??
    getProductById(generation.product_ref)?.imageUrl ??
    null
  );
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

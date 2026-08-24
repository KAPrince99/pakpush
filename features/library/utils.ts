import type { LibraryItem } from "@/features/library/types";
import { getModelById } from "@/features/models/catalog";
import { getProductById } from "@/features/products/catalog";
import type { ModelSource } from "@/types/generation";

export function getLibraryItemKey(item: Pick<LibraryItem, "kind" | "id">) {
  return `${item.kind}:${item.id}`;
}

type ProductRefLike = {
  product_ref: string;
};

type ModelRefLike = {
  model_source: ModelSource;
  model_ref: string;
  model_image_url: string;
};

export function getGenerationProductName(generation: ProductRefLike): string {
  return getProductById(generation.product_ref)?.name ?? "Product";
}

type CampaignProductLike = ProductRefLike & {
  product_name: string | null;
  product_image_url: string;
};

export function getCampaignProductName(generation: CampaignProductLike): string {
  return (
    generation.product_name ??
    getProductById(generation.product_ref)?.name ??
    "Product"
  );
}

export function getCampaignProductImage(
  generation: CampaignProductLike,
): string {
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
  return getProductById(generation.product_ref)?.imageUrl ?? null;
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

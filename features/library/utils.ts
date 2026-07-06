import { getModelById } from "@/features/models/catalog";
import { getProductById } from "@/features/products/catalog";
import type { Generation } from "@/types/generation";

export function getGenerationProductName(generation: Generation): string {
  return getProductById(generation.product_ref)?.name ?? "Product";
}

export function getGenerationModelName(generation: Generation): string {
  if (generation.model_source === "upload") {
    return "Custom model";
  }

  return getModelById(generation.model_ref)?.name ?? "Preset model";
}

export function getGenerationModelImage(generation: Generation): string | null {
  if (generation.model_source === "upload") {
    return generation.model_image_url;
  }

  return getModelById(generation.model_ref)?.imageUrl ?? null;
}

export function getGenerationProductImage(
  generation: Generation,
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

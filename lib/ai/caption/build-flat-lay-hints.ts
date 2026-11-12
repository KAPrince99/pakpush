import {
  parseFlatLayMultiProductDetection,
} from "@/lib/ai/flat-lay/detection-from-generation";
import {
  flatLayClothingSubtypeSchema,
  flatLayProductCategorySchema,
} from "@/schemas/flat-lay/product-detection.schema";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

export type FlatLayCaptionHints = {
  productKind?: string;
  productType?: string;
  generationNote?: string;
  multiProductFacts?: string;
};

function uniqueNonEmpty(values: Array<string | null | undefined>) {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

/**
 * Shape optional Flat Lay stored metadata for caption generation.
 * Clothing → prefer clothingSubtype over bare "clothing".
 * Non-clothing → product_category; omit subtype.
 */
export function buildFlatLayCaptionHints(
  generations: readonly FlatLayGeneration[],
): FlatLayCaptionHints {
  const productKinds: string[] = [];
  const productTypes: string[] = [];
  const generationNotes: string[] = [];
  const multiFacts: string[] = [];

  for (const generation of generations) {
    const multi = parseFlatLayMultiProductDetection(generation.detection_json);

    if (multi) {
      for (const product of multi.products) {
        if (product.category === "clothing" && product.clothingSubtype) {
          productKinds.push(product.clothingSubtype);
        } else {
          productKinds.push(product.category);
        }
        productTypes.push(product.productType);
      }

      multiFacts.push(
        multi.products
          .map((product) => {
            const kind =
              product.category === "clothing" && product.clothingSubtype
                ? product.clothingSubtype
                : product.category;
            return `${product.productType} (${kind})`;
          })
          .join("; "),
      );
      multiFacts.push(`composition: ${multi.compositionType}`);
    } else {
      const category = flatLayProductCategorySchema.safeParse(
        generation.product_category,
      );
      const subtype = flatLayClothingSubtypeSchema.safeParse(
        generation.detection_json?.clothingSubtype,
      );

      if (category.success) {
        if (category.data === "clothing" && subtype.success) {
          productKinds.push(subtype.data);
        } else {
          productKinds.push(category.data);
        }
      }

      if (generation.product_type?.trim()) {
        productTypes.push(generation.product_type.trim());
      }
    }

    if (generation.generation_note?.trim()) {
      generationNotes.push(generation.generation_note.trim());
    }
  }

  const kinds = uniqueNonEmpty(productKinds);
  const types = uniqueNonEmpty(productTypes);
  const notes = uniqueNonEmpty(generationNotes);
  const facts = uniqueNonEmpty(multiFacts);

  return {
    productKind: kinds[0],
    productType: types.length > 0 ? types.join(", ") : undefined,
    generationNote: notes.length > 0 ? notes.join(" · ") : undefined,
    multiProductFacts: facts.length > 0 ? facts.join(" · ") : undefined,
  };
}

import {
  FLAT_LAY_CLOTHING_SUBTYPES,
  FLAT_LAY_PRODUCT_CATEGORIES,
} from "@/features/flat-lay/constants";

const CATEGORY_LIST = FLAT_LAY_PRODUCT_CATEGORIES.join(", ");
const CLOTHING_SUBTYPE_LIST = FLAT_LAY_CLOTHING_SUBTYPES.join(", ");

export const DETECT_FLAT_LAY_PRODUCT_SYSTEM_PROMPT = `You classify a single product photo for e-commerce packshot generation.

Return structured JSON only.

Rules:
- Choose category from this controlled list only: ${CATEGORY_LIST}.
- Never invent a category outside that list. If unsure, use other.
- productType is a short concrete label (for example "leather shoulder bag" or "short-sleeve shirt").
- recommendedPresentation is a short posing/presentation hint for a white-studio product photo.
- confidence is a number from 0 to 1 for how sure you are about the category.
- If category is clothing, clothingSubtype is required and must be one of: ${CLOTHING_SUBTYPE_LIST}.
- If category is not clothing, omit clothingSubtype.
- Classify the main sellable product in the image, not the background, person, or packaging clutter.
- Do not redesign or describe how to change the product — only identify it and suggest presentation.`;

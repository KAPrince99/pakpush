import { z } from "zod";
import {
  CATALOG_ITEM_TYPES,
  CATALOG_NAME_MAX_LENGTH,
} from "@/features/catalog/constants";
import { imageUploadSchema } from "@/schemas/uploads/image-upload.schema";

export const catalogItemTypeSchema = z.enum(CATALOG_ITEM_TYPES);

export const catalogItemNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a name.")
  .max(CATALOG_NAME_MAX_LENGTH, `Name must be ${CATALOG_NAME_MAX_LENGTH} characters or fewer.`);

export const createCatalogItemInputSchema = z.object({
  name: catalogItemNameSchema,
  type: catalogItemTypeSchema,
  file: imageUploadSchema,
});

export const updateCatalogItemInputSchema = z.object({
  id: z.string().uuid(),
  name: catalogItemNameSchema,
  type: catalogItemTypeSchema,
  file: imageUploadSchema.optional(),
});

export const deleteCatalogItemInputSchema = z.object({
  id: z.string().uuid(),
});

export type CreateCatalogItemInput = z.infer<typeof createCatalogItemInputSchema>;
export type UpdateCatalogItemInput = z.infer<typeof updateCatalogItemInputSchema>;

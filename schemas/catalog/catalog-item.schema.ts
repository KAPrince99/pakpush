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
  .max(
    CATALOG_NAME_MAX_LENGTH,
    `Name must be ${CATALOG_NAME_MAX_LENGTH} characters or fewer.`,
  );

export const catalogItemIdSchema = z.string().uuid();

/** Service/route input after file upload (URL-based). */
export const createCatalogItemServiceInputSchema = z.object({
  id: catalogItemIdSchema.optional(),
  name: catalogItemNameSchema,
  type: catalogItemTypeSchema,
  imageUrl: z.string().url(),
});

export const updateCatalogItemServiceInputSchema = z.object({
  id: catalogItemIdSchema,
  name: catalogItemNameSchema,
  type: catalogItemTypeSchema,
  imageUrl: z.string().url().optional(),
});

/** Client multipart shape before route upload-normalize. */
export const createCatalogItemInputSchema = z.object({
  name: catalogItemNameSchema,
  type: catalogItemTypeSchema,
  file: imageUploadSchema,
});

export const updateCatalogItemInputSchema = z.object({
  id: catalogItemIdSchema,
  name: catalogItemNameSchema,
  type: catalogItemTypeSchema,
  file: imageUploadSchema.optional(),
});

export const deleteCatalogItemInputSchema = z.object({
  id: catalogItemIdSchema,
});

export type CreateCatalogItemServiceInput = z.infer<
  typeof createCatalogItemServiceInputSchema
>;
export type UpdateCatalogItemServiceInput = z.infer<
  typeof updateCatalogItemServiceInputSchema
>;
export type CreateCatalogItemInput = z.infer<typeof createCatalogItemInputSchema>;
export type UpdateCatalogItemInput = z.infer<typeof updateCatalogItemInputSchema>;

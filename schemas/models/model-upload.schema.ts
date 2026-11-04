import {
  IMAGE_UPLOAD_MAX_BYTES,
  imageUploadSchema,
  type ImageUploadInput,
} from "@/schemas/uploads/image-upload.schema";

export const MODEL_UPLOAD_MAX_BYTES = IMAGE_UPLOAD_MAX_BYTES;

export const modelUploadSchema = imageUploadSchema;

export type ModelUploadInput = ImageUploadInput;

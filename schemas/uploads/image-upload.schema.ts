import { z } from "zod";

export const IMAGE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/jfif",
  "image/pjpeg",
]);

const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".jfif"]);

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index === -1 ? "" : fileName.slice(index).toLowerCase();
}

function isAllowedImageFile(file: File) {
  const extension = getFileExtension(file.name);
  return allowedMimeTypes.has(file.type) || allowedExtensions.has(extension);
}

export const imageUploadSchema = z
  .instanceof(File)
  .refine((file) => file.size > 0, "File is empty.")
  .refine(
    (file) => file.size <= IMAGE_UPLOAD_MAX_BYTES,
    "Image must be 10MB or smaller.",
  )
  .refine(
    isAllowedImageFile,
    "Upload a JPG, PNG, WebP, AVIF, or JFIF image.",
  );

export type ImageUploadInput = z.infer<typeof imageUploadSchema>;

import type { UploadedModel } from "@/features/models/types";
import type { UploadedGarment } from "@/features/image-reference/types";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

export function createImageFile(name = "photo.jpg") {
  return new File([new Uint8Array([1, 2, 3, 4])], name, { type: "image/jpeg" });
}

export function createUploadedPhoto(
  name = "photo.jpg",
): UploadedModel {
  const file = createImageFile(name);

  return {
    file,
    previewUrl: `https://example.com/${name}`,
    fileName: name,
    fileSize: file.size,
    mimeType: file.type,
  };
}

export function createUploadedGarment(
  name = "garment.jpg",
  confirmed = false,
): UploadedGarment {
  return {
    ...createUploadedPhoto(name),
    confirmed,
  };
}

export function createImageReferenceGeneration(
  overrides: Partial<ImageReferenceGeneration> = {},
): ImageReferenceGeneration {
  return {
    id: "823bc8cc-d878-43ec-8b1f-d7c137f9a856",
    user_id: "user-1",
    project_id: null,
    reference_image_url: "https://example.com/reference.jpg",
    model_ref: null,
    model_source: null,
    model_image_url: null,
    top_front_url: "https://example.com/top.jpg",
    top_back_url: null,
    bottom_front_url: null,
    bottom_back_url: null,
    status: "processing",
    stage: "generating",
    output_url: null,
    error: null,
    error_code: null,
    generation_note: null,
    created_at: "2026-10-22T00:00:00.000Z",
    updated_at: "2026-10-22T00:00:00.000Z",
    completed_at: null,
    ...overrides,
  };
}

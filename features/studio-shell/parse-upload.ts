import type { UploadedModel } from "@/features/models/types";
import { imageUploadSchema } from "@/schemas/uploads/image-upload.schema";

export function parseStudioUpload(file: File) {
  const result = imageUploadSchema.safeParse(file);

  if (!result.success) {
    return {
      ok: false as const,
      error: result.error.issues[0]?.message ?? "Invalid image file.",
    };
  }

  return {
    ok: true as const,
    value: {
      file,
      previewUrl: URL.createObjectURL(file),
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "image/jpeg",
    } satisfies UploadedModel,
  };
}

import "server-only";

import { randomUUID } from "node:crypto";
import { GENERATIONS_BUCKET } from "@/features/generations/constants";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";

type UploadBody = Buffer | ArrayBuffer | Uint8Array;

type UploadOptions = {
  contentType: string;
  extension?: string;
  fileName?: string;
};

/**
 * Always copy into an ArrayBuffer-backed Buffer.
 * sharp's wasm runtime can return SharedArrayBuffer-backed views; Supabase
 * storage / fetch reject those ("SharedArrayBuffer is not allowed").
 */
function toBuffer(body: UploadBody): Buffer {
  if (Buffer.isBuffer(body)) {
    return Buffer.from(body);
  }

  if (body instanceof ArrayBuffer) {
    return Buffer.from(new Uint8Array(body));
  }

  return Buffer.from(body);
}

function extensionFromContentType(contentType: string) {
  switch (contentType) {
    case "image/jpeg":
    case "image/jpg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    default:
      return "webp";
  }
}

export function buildModelUploadPath(userId: string, fileId: string, extension: string) {
  return `${userId}/uploads/${fileId}.${extension}`;
}

export function buildUserModelPresetPath(
  userId: string,
  slug: string,
  extension: string,
) {
  return `${userId}/presets/${slug}.${extension}`;
}

export function buildCatalogItemPath(
  userId: string,
  itemId: string,
  extension: string,
) {
  return `${userId}/catalog/${itemId}.${extension}`;
}

export function buildOutputPath(
  userId: string,
  generationId: string,
  extension: string,
  fileName = "output",
) {
  return `${userId}/${generationId}/${fileName}.${extension}`;
}

export function buildBufferInstagramExportPath(
  userId: string,
  operationId: string,
  index: number,
  extension = "jpg",
  format: "post" | "story" = "post",
) {
  const folder = format === "story" ? "ig-story" : "ig";
  return `buffer/${userId}/${operationId}/${folder}/${index}.${extension}`;
}

export function getGenerationPublicUrl(path: string): string {
  const supabase = createAdminSupabaseClient();

  const { data } = supabase.storage.from(GENERATIONS_BUCKET).getPublicUrl(path);

  return data.publicUrl;
}

export function getGenerationStoragePath(publicUrl: string): string | null {
  const marker = `/storage/v1/object/public/${GENERATIONS_BUCKET}/`;
  const index = publicUrl.indexOf(marker);

  if (index === -1) {
    return null;
  }

  return decodeURIComponent(publicUrl.slice(index + marker.length));
}

/** Catalog photos live at `{userId}/catalog/{itemId}.{ext}` and belong to Catalog. */
export function isCatalogStoragePath(path: string) {
  const segments = path.split("/").filter(Boolean);
  return segments.length >= 3 && segments[1] === "catalog";
}

/**
 * Storage path a generation may delete. Catalog photos stay, because a look
 * can reuse that URL and Catalog still owns the file.
 */
export function generationOwnedStoragePath(
  publicUrl: string | null | undefined,
): string | null {
  if (!publicUrl) {
    return null;
  }

  const path = getGenerationStoragePath(publicUrl);
  if (!path || isCatalogStoragePath(path)) {
    return null;
  }

  return path;
}

export async function removeGenerationObjects(paths: string[]): Promise<void> {
  const targets = paths.filter((path) => path.length > 0);

  if (targets.length === 0) {
    return;
  }

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase.storage
    .from(GENERATIONS_BUCKET)
    .remove(targets);

  if (error) {
    // A failed file cleanup should not block deleting the database row.
    logServerError(error, "generationStorage.removeGenerationObjects");
  }
}

async function uploadToGenerationsBucket(
  path: string,
  body: UploadBody,
  contentType: string,
) {
  const supabase = createAdminSupabaseClient();

  const { error } = await supabase.storage.from(GENERATIONS_BUCKET).upload(
    path,
    toBuffer(body),
    {
      contentType,
      upsert: true,
    },
  );

  if (error) {
    logServerError(error, "generationStorage.uploadToGenerationsBucket");
    throw new AppError("Unable to upload image.", "INTERNAL", 500);
  }

  return getGenerationPublicUrl(path);
}

export async function uploadModelImage(
  userId: string,
  body: UploadBody,
  options: UploadOptions,
) {
  const extension = options.extension ?? extensionFromContentType(options.contentType);
  const fileId = randomUUID();
  const path = buildModelUploadPath(userId, fileId, extension);

  const publicUrl = await uploadToGenerationsBucket(path, body, options.contentType);

  return {
    path,
    fileId,
    publicUrl,
  };
}

export async function uploadGenerationOutput(
  userId: string,
  generationId: string,
  body: UploadBody,
  options: UploadOptions,
) {
  const extension = options.extension ?? extensionFromContentType(options.contentType);
  const path = buildOutputPath(userId, generationId, extension, options.fileName);

  const publicUrl = await uploadToGenerationsBucket(path, body, options.contentType);

  return {
    path,
    publicUrl,
  };
}

export async function uploadBufferInstagramExport(
  userId: string,
  operationId: string,
  index: number,
  body: UploadBody,
  options: UploadOptions & { format?: "post" | "story" },
) {
  const extension = options.extension ?? extensionFromContentType(options.contentType);
  const path = buildBufferInstagramExportPath(
    userId,
    operationId,
    index,
    extension,
    options.format ?? "post",
  );

  const publicUrl = await uploadToGenerationsBucket(path, body, options.contentType);

  return {
    path,
    publicUrl,
  };
}

export async function uploadUserModelPreset(
  userId: string,
  slug: string,
  body: UploadBody,
  options: UploadOptions,
) {
  const extension = options.extension ?? extensionFromContentType(options.contentType);
  const path = buildUserModelPresetPath(userId, slug, extension);

  const publicUrl = await uploadToGenerationsBucket(path, body, options.contentType);

  return {
    path,
    publicUrl,
  };
}

export async function uploadCatalogItemImage(
  userId: string,
  itemId: string,
  body: UploadBody,
  options: UploadOptions,
) {
  const extension = options.extension ?? extensionFromContentType(options.contentType);
  const path = buildCatalogItemPath(userId, itemId, extension);

  const publicUrl = await uploadToGenerationsBucket(path, body, options.contentType);

  return {
    path,
    publicUrl,
  };
}

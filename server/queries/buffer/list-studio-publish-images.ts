"use server";

import { STUDIO_PUBLISH_IMAGE_PAGE_SIZE } from "@/lib/buffer/studio-publish-images";
import { logServerError } from "@/lib/errors";
import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import type { ListLibraryGenerationsInput } from "@/schemas/generations/generation.schema";
import { listStudioPublishImagesForUser } from "@/services/buffer/list-studio-publish-images.service";
import { requireCurrentUser } from "@/services/users/user.service";

export async function listStudioPublishImagesQuery(
  params: ListLibraryGenerationsInput = {
    limit: STUDIO_PUBLISH_IMAGE_PAGE_SIZE,
    offset: 0,
  },
) {
  try {
    const user = await requireCurrentUser();
    const parsed = listLibraryGenerationsSchema.parse(params);
    return await listStudioPublishImagesForUser(user.id, parsed);
  } catch (error) {
    logServerError(error, "listStudioPublishImagesQuery");
    throw error;
  }
}

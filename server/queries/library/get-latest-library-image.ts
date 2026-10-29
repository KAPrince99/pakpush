"use server";

import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";
import { logServerError } from "@/lib/errors";
import { listLibraryItemsForUser } from "@/services/library/list-library-items.service";
import { requireCurrentUser } from "@/services/users/user.service";

export async function getLatestLibraryImageQuery(): Promise<string | null> {
  try {
    const user = await requireCurrentUser();
    const page = await listLibraryItemsForUser(user.id, {
      limit: 12,
      offset: 0,
    });
    const latest = page.items.find((item) => isPublicImageUrl(item.output_url));

    return latest?.output_url ?? null;
  } catch (error) {
    logServerError(error, "getLatestLibraryImageQuery");
    return null;
  }
}

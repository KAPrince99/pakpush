"use server";

import { listLibraryItemsForUser } from "@/services/library/list-library-items.service";
import { requireCurrentUser } from "@/services/users/user.service";
import { logServerError } from "@/lib/errors";
import type { ListLibraryGenerationsInput } from "@/schemas/generations/generation.schema";

export async function listLibraryItemsQuery(
  params: ListLibraryGenerationsInput,
) {
  try {
    const user = await requireCurrentUser();
    return await listLibraryItemsForUser(user.id, params);
  } catch (error) {
    logServerError(error, "listLibraryItemsQuery");
    throw error;
  }
}

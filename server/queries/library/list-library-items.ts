"use server";

import { listLibraryItemsForUser } from "@/services/library/list-library-items.service";
import { syncCurrentUser } from "@/services/users/user.service";
import { logServerError } from "@/lib/errors";
import type { ListLibraryGenerationsInput } from "@/schemas/generations/generation.schema";

export async function listLibraryItemsQuery(
  params: ListLibraryGenerationsInput,
) {
  try {
    const user = await syncCurrentUser();
    return await listLibraryItemsForUser(user.id, params);
  } catch (error) {
    logServerError(error, "listLibraryItemsQuery");
    throw error;
  }
}

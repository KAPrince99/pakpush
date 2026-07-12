"use server";

import { listLibraryItemsForUser } from "@/services/library/list-library-items.service";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ListLibraryGenerationsInput } from "@/schemas/generations/generation.schema";

export async function listLibraryItemsQuery(
  params: ListLibraryGenerationsInput,
) {
  const user = await syncCurrentUser();
  return listLibraryItemsForUser(user.id, params);
}

"use server";

import { listCompletedGenerationsForUser } from "@/services/generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ListLibraryGenerationsInput } from "@/schemas/generations/generation.schema";

export async function listLibraryGenerationsQuery(
  params: ListLibraryGenerationsInput,
) {
  const user = await syncCurrentUser();

  return listCompletedGenerationsForUser(user.id, params);
}

"use server";

import { listGenerationsForUser } from "@/services/generations";
import { syncCurrentUser } from "@/services/users/user.service";

export async function listGenerationsQuery(limit?: number) {
  const user = await syncCurrentUser();

  return listGenerationsForUser(user.id, limit);
}

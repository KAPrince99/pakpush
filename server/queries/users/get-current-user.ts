"use server";

import { syncCurrentUser } from "@/services/users/user.service";

export async function getCurrentUserQuery() {
  return syncCurrentUser();
}

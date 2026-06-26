"use server";

import { requireAuth } from "@/services/auth/auth.service";
import { getUserByClerkId } from "@/services/users/user.service";

export async function getCurrentUserQuery() {
  const authContext = await requireAuth();
  return getUserByClerkId(authContext.userId);
}

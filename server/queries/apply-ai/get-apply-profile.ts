"use server";

import { getApplyProfileForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ApplyProfileQueryResult } from "@/types/apply-ai";

export async function getApplyProfileQuery(): Promise<ApplyProfileQueryResult> {
  const user = await syncCurrentUser();
  return getApplyProfileForUser(user.id, {
    fullName: user.full_name,
    email: user.email,
  });
}

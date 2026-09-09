"use server";

import { getApplyProfileForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ApplyProfileQueryResult } from "@/types/apply-ai";

export async function getApplyProfileQuery(): Promise<ApplyProfileQueryResult> {
  const user = await syncCurrentUser();
  const profile = await getApplyProfileForUser(user.id);

  return {
    profile,
    defaults: {
      fullName: user.full_name,
      email: user.email,
    },
  };
}

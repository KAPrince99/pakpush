"use server";

import { listApplyCvsForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ApplyCvListItem } from "@/types/apply-ai";

export async function listApplyCvsQuery(): Promise<ApplyCvListItem[]> {
  const user = await syncCurrentUser();
  return listApplyCvsForUser(user.id);
}

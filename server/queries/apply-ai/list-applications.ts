"use server";

import { listApplyApplicationsForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ApplyApplicationListItem } from "@/types/apply-ai";

export async function listApplyApplicationsQuery(): Promise<
  ApplyApplicationListItem[]
> {
  const user = await syncCurrentUser();
  return listApplyApplicationsForUser(user.id);
}

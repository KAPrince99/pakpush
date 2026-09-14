"use server";

import { applyCvIdSchema } from "@/schemas/apply-ai/cv.schema";
import { getApplyCvForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ApplyCvDetail } from "@/types/apply-ai";

export async function getApplyCvQuery(id: string): Promise<ApplyCvDetail | null> {
  const parsed = applyCvIdSchema.safeParse(id);

  if (!parsed.success) {
    return null;
  }

  const user = await syncCurrentUser();
  return getApplyCvForUser(user.id, parsed.data);
}

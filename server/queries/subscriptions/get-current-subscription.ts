"use server";

import { requireAuth } from "@/services/auth/auth.service";
import { getUserByClerkId } from "@/services/users/user.service";
import { getSubscriptionByUserId } from "@/services/subscriptions/subscription.service";

export async function getCurrentSubscriptionQuery() {
  const authContext = await requireAuth();
  const user = await getUserByClerkId(authContext.userId);

  if (!user) {
    return null;
  }

  return getSubscriptionByUserId(user.id);
}

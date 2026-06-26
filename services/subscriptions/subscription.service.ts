import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AppError, logServerError } from "@/lib/errors";
import type { UpsertSubscriptionInput } from "@/schemas/subscriptions/subscription.schema";
import type { Subscription, SubscriptionInsert } from "@/types/subscription";

const SUBSCRIPTION_COLUMNS =
  "id, user_id, status, plan_id, stripe_customer_id, stripe_subscription_id, current_period_end, created_at, updated_at";

export async function getSubscriptionByUserId(
  userId: string,
): Promise<Subscription | null> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("subscriptions")
    .select(SUBSCRIPTION_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "subscriptionService.getSubscriptionByUserId");
    throw new AppError("Unable to load subscription.", "INTERNAL", 500);
  }

  return data;
}

export async function upsertSubscription(
  input: UpsertSubscriptionInput,
): Promise<Subscription> {
  const supabase = await createServerSupabaseClient();

  const payload: SubscriptionInsert = {
    user_id: input.userId,
    plan_id: input.planId,
    status: input.status,
    stripe_customer_id: input.stripeCustomerId ?? null,
    stripe_subscription_id: input.stripeSubscriptionId ?? null,
    current_period_end: input.currentPeriodEnd ?? null,
  };

  const { data, error } = await supabase
    .from("subscriptions")
    .upsert(payload, { onConflict: "user_id" })
    .select(SUBSCRIPTION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "subscriptionService.upsertSubscription");
    throw new AppError("Unable to save subscription.", "INTERNAL", 500);
  }

  return data;
}

export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const subscription = await getSubscriptionByUserId(userId);
  return subscription?.status === "active" || subscription?.status === "trialing";
}

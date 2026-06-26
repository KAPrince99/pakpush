export const SUBSCRIPTION_PLANS = {
  free: "free",
  pro: "pro",
  enterprise: "enterprise",
} as const;

export type SubscriptionPlanId =
  (typeof SUBSCRIPTION_PLANS)[keyof typeof SUBSCRIPTION_PLANS];

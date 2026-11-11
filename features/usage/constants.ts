export const STARTER_CREDIT_BALANCE = 20;
/** Free plan monthly allotment (hard reset each UTC month). */
export const FREE_MONTHLY_CREDITS = STARTER_CREDIT_BALANCE;

export const USER_PLANS = ["free", "pro"] as const;
export type UserPlan = (typeof USER_PLANS)[number];

export const USER_PLAN_LABELS: Record<UserPlan, string> = {
  free: "Free",
  pro: "Pro",
};

export const CREDIT_TOOLS = [
  "flat_lay",
  "on_model",
  "image_reference",
] as const;

export type CreditTool = (typeof CREDIT_TOOLS)[number];

/** Credits charged per successful output image. */
export const CREDITS_PER_IMAGE: Record<CreditTool, number> = {
  flat_lay: 2,
  on_model: 3,
  image_reference: 3,
};

export const CREDIT_TOOL_LABELS: Record<CreditTool, string> = {
  flat_lay: "Flat Lay",
  on_model: "On-Model",
  image_reference: "Image Reference",
};

export const CREDIT_IMAGE_SLOTS = ["output", "front", "back"] as const;

export type CreditImageSlot = (typeof CREDIT_IMAGE_SLOTS)[number];

export type UsagePeriod = "week" | "month";

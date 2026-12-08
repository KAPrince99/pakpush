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
  "ai_caption",
  "virtual_try_on",
] as const;

export type CreditTool = (typeof CREDIT_TOOLS)[number];

/** Credits charged per successful billed unit (studio output image or AI caption). */
export const CREDITS_PER_IMAGE: Record<CreditTool, number> = {
  flat_lay: 2,
  on_model: 3,
  image_reference: 3,
  ai_caption: 1,
  virtual_try_on: 2,
};

export const CREDIT_TOOL_LABELS: Record<CreditTool, string> = {
  flat_lay: "Flat Lay",
  on_model: "On-Model",
  image_reference: "Image Reference",
  ai_caption: "AI Caption",
  virtual_try_on: "Virtual Try-On",
};

export const CREDIT_IMAGE_SLOTS = ["output", "front", "back"] as const;

export type CreditImageSlot = (typeof CREDIT_IMAGE_SLOTS)[number];

export type UsagePeriod = "week" | "month";

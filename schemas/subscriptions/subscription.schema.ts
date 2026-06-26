import { z } from "zod";

export const subscriptionStatusSchema = z.enum([
  "active",
  "canceled",
  "past_due",
  "trialing",
  "inactive",
]);

export const upsertSubscriptionSchema = z.object({
  userId: z.string().uuid(),
  planId: z.string().min(1),
  status: subscriptionStatusSchema.default("inactive"),
  stripeCustomerId: z.string().nullable().optional(),
  stripeSubscriptionId: z.string().nullable().optional(),
  currentPeriodEnd: z.string().datetime().nullable().optional(),
});

export type UpsertSubscriptionInput = z.infer<typeof upsertSubscriptionSchema>;

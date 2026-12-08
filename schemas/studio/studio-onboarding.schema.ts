import { z } from "zod";

export const studioOnboardingKeySchema = z.enum([
  "flat_lay",
  "on_model",
  "image_reference",
  "virtual_try_on",
  "buffer_post",
]);

export const studioOnboardingStatusSchema = z.enum([
  "not_started",
  "skipped",
  "completed",
]);

export const upsertStudioOnboardingInputSchema = z.object({
  studioKey: studioOnboardingKeySchema,
  status: z.enum(["skipped", "completed"]),
});

export const resetStudioOnboardingInputSchema = z.object({
  studioKey: studioOnboardingKeySchema,
});

export type UpsertStudioOnboardingInput = z.infer<
  typeof upsertStudioOnboardingInputSchema
>;

export type ResetStudioOnboardingInput = z.infer<
  typeof resetStudioOnboardingInputSchema
>;

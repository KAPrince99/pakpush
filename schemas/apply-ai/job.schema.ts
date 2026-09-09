import { z } from "zod";

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (value) => value === "" || /^https?:\/\/.+/i.test(value),
    "Enter a URL starting with http:// or https://.",
  );

export const createApplyApplicationSchema = z.object({
  title: z.string().trim().min(1, "Enter the job title.").max(160),
  company: z.string().trim().min(1, "Enter the company.").max(160),
  location: z.string().trim().max(160),
  url: optionalHttpUrlSchema,
  description: z
    .string()
    .trim()
    .min(80, "Paste the full job description.")
    .max(20000, "Job description must be 20,000 characters or fewer."),
});

export type CreateApplyApplicationInput = z.infer<
  typeof createApplyApplicationSchema
>;

export const applyApplicationIdSchema = z.string().uuid("Invalid application.");

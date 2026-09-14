import { z } from "zod";

export const applyJobFormSchema = z.object({
  title: z.string().trim().min(1, "Enter the job title.").max(160),
  company: z.string().trim().min(1, "Enter the company.").max(160),
  description: z
    .string()
    .trim()
    .min(1, "Paste the job description.")
    .max(20_000, "Job description is too long."),
});

export type ApplyJobFormValues = z.infer<typeof applyJobFormSchema>;

export const APPLY_JOB_FORM_DEFAULTS: ApplyJobFormValues = {
  title: "",
  company: "",
  description: "",
};

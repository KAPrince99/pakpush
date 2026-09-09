import { z } from "zod";

export const APPLY_SENIORITY_LEVELS = [
  "intern",
  "junior",
  "mid",
  "senior",
  "staff",
  "principal",
  "lead",
  "manager",
  "director",
  "unknown",
] as const;

export const applySenioritySchema = z.enum(APPLY_SENIORITY_LEVELS);

export const jobAnalysisContentSchema = z.object({
  jobTitle: z.string(),
  company: z.string(),
  seniority: applySenioritySchema,
  location: z.string(),
  requiredSkills: z.array(z.string()),
  preferredSkills: z.array(z.string()),
  technologies: z.array(z.string()),
  responsibilities: z.array(z.string()),
  keywords: z.array(z.string()),
  qualifications: z.array(z.string()),
  experienceRequirements: z.array(z.string()),
  summary: z.string(),
});

export type JobAnalysisContent = z.infer<typeof jobAnalysisContentSchema>;

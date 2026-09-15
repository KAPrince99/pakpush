import { z } from "zod";
import type { ApplyResume } from "@/schemas/apply-ai/profile.schema";

export const APPLY_CV_MAX_EXPERIENCE_BULLETS = 5;
export const APPLY_CV_MAX_PROJECT_BULLETS = 3;

const idList = z.array(z.string());

export const applyTailoredCvDraftSchema = z.object({
  headline: z
    .string()
    .describe(
      "Job-aligned headline from SOURCE_RESUME experience. Frontend role: Frontend Engineer. Full-stack role: Full-Stack Engineer, not Frontend-Focused Full-Stack Engineer. Do not copy the job posting title.",
    ),
  professionalSummary: z
    .string()
    .describe(
      "2-3 sentence summary rewritten for this job from SOURCE_RESUME facts only. Do not copy SOURCE_RESUME.professionalSummary. Match the job emphasis (frontend, full-stack, AI, or product).",
    ),
  skillIds: idList,
  experiences: z.array(
    z.object({
      id: z.string(),
      bullets: z.array(z.string()).max(APPLY_CV_MAX_EXPERIENCE_BULLETS),
    }),
  ),
  projects: z.array(
    z.object({
      id: z.string(),
      bullets: z.array(z.string()).max(APPLY_CV_MAX_PROJECT_BULLETS),
    }),
  ),
  educationIds: idList,
  certificationIds: idList,
});

export type ApplyTailoredCvDraft = z.infer<typeof applyTailoredCvDraftSchema>;

export type ApplyTailoredCv = Pick<
  ApplyResume,
  | "fullName"
  | "email"
  | "phone"
  | "location"
  | "headline"
  | "professionalSummary"
  | "linkedinUrl"
  | "githubUrl"
  | "portfolioUrl"
  | "websiteUrl"
  | "skills"
  | "experiences"
  | "projects"
  | "education"
  | "certifications"
> & {
  jobTitle: string;
  company: string;
};

export type ApplyCvPdfResult = {
  id?: string;
  fileName: string;
  pdfBase64: string;
  jobTitle: string;
  company: string;
};

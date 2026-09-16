import { z } from "zod";
import type { ApplyResume } from "@/schemas/apply-ai/profile.schema";

export const APPLY_CV_MAX_EXPERIENCE_BULLETS = 5;
export const APPLY_CV_MAX_PROJECT_BULLETS = 3;

const idList = z.array(z.string());

export const applyTailoredCvDraftSchema = z.object({
  headline: z
    .string()
    .describe(
      "Job-aligned headline from SOURCE_RESUME. Frontend role: Frontend Engineer. Full-stack role: Full-Stack Engineer. Do not copy distinctive posting titles such as Product Engineer. Frontend Engineer and Full-Stack Engineer are allowed even when they match the posting.",
    ),
  professionalSummary: z
    .string()
    .describe(
      "2-3 sentence summary rewritten for this job using SOURCE_RESUME facts. Keep concrete products and user counts. No generic filler such as expertise or proven ability. Full-stack role: do not say frontend-focused.",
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

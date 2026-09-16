import { z } from "zod";
import type { ApplyResume } from "@/schemas/apply-ai/profile.schema";

export const APPLY_CV_MAX_EXPERIENCE_BULLETS = 8;
export const APPLY_CV_MAX_PROJECT_BULLETS = 3;

const idList = z.array(z.string());

export const applyTailoredCvDraftSchema = z.object({
  headline: z
    .string()
    .describe(
      "From the role-family menu only. Frontend: Frontend Engineer. Full-stack: Full-Stack Engineer. Applied AI: Software Engineer (AI). Optional 1-3 SOURCE_RESUME technologies after ·. Never use the Profile headline or Frontend-Focused Full-Stack Engineer. Distinctive posting titles such as Product Engineer are not allowed. Frontend Engineer and Full-Stack Engineer are allowed even when they match the posting.",
    ),
  professionalSummary: z
    .string()
    .describe(
      "Rewrite 2-3 sentences for this role family. Do not copy SOURCE_RESUME.professionalSummary. Sentence 1: identity for this job plus strongest proof. Sentence 2: matching SOURCE_RESUME stack. Sentence 3: one shipped outcome already in SOURCE_RESUME. Full-stack: never say frontend-focused. Keep 200+ users exactly when relevant and present.",
    ),
  skillIds: idList,
  experiences: z.array(
    z.object({
      id: z.string(),
      bullets: z
        .array(z.string())
        .max(APPLY_CV_MAX_EXPERIENCE_BULLETS)
        .describe(
          "Rewrite only this role's existing bullets. Rank by job overlap. Minimum 6 when the source role has 6 or more. Use every source bullet if it has fewer. Strongest match first. Do not invent or move facts.",
        ),
    }),
  ),
  projects: z.array(
    z.object({
      id: z.string(),
      bullets: z
        .array(z.string())
        .max(APPLY_CV_MAX_PROJECT_BULLETS)
        .describe(
          "Optional. Rewrite only this project's existing bullets. Maximum 3. Prefer one relevant project.",
        ),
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

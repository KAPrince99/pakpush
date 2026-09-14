import { z } from "zod";
import type { ApplyResume } from "@/schemas/apply-ai/profile.schema";

const idList = z.array(z.string());

export const applyTailoredCvDraftSchema = z.object({
  headline: z.string(),
  professionalSummary: z.string(),
  skillIds: idList,
  experiences: z.array(
    z.object({
      id: z.string(),
      bullets: z.array(z.string()).max(12),
    }),
  ),
  projects: z.array(
    z.object({
      id: z.string(),
      bullets: z.array(z.string()).max(8),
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

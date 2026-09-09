import { APPLY_SKILL_CATEGORIES } from "@/schemas/apply-ai/profile.schema";

export const APPLY_AI_COPY = {
  productName: "ApplyAI",
  dashboardEyebrow: "Job applications",
  dashboardTitle: "ApplyAI",
  dashboardDescription:
    "Tailor your CV to a specific job using only experience you already have.",
  emptyTitle: "Create your master profile",
  emptyDescription:
    "Save your real experience first. Later, ApplyAI will rewrite how that experience is presented — never invent qualifications.",
  emptyCta: "Create master profile",
  editProfile: "Edit profile",
  viewProfile: "View profile",
  applicationsEmpty:
    "No applications yet. Paste a job description to extract requirements.",
  applicationsTitle: "Applications",
  applicationsDescription:
    "Each job gets its own workspace. Analysis uses the posting text only.",
  newApplication: "Analyze a job",
  newApplicationTitle: "New application",
  newApplicationDescription:
    "Paste a job description. ApplyAI will extract requirements — it will not write a CV yet.",
  analyzing: "Analyzing job description…",
  analysisFailed: "Unable to analyze this job description.",
  retryAnalysis: "Retry analysis",
  noProfileForJob:
    "Save your master profile before analyzing a job. The profile is the source of truth for later matching.",
  recentApplications: "Recent applications",
  viewApplication: "Open",
  analyzed: "Analyzed",
  pendingAnalysis: "Not analyzed",
  jobDescription: "Job description",
  extractedTitle: "Extracted title",
  extractedCompany: "Extracted company",
  seniority: "Seniority",
  requiredSkills: "Required skills",
  preferredSkills: "Preferred skills",
  technologies: "Technologies",
  responsibilities: "Responsibilities",
  keywords: "Keywords",
  qualifications: "Qualifications",
  experienceRequirements: "Experience requirements",
  analysisSummary: "Summary",
  noneListed: "None listed.",
  profileTitle: "Master profile",
  profileDescription:
    "This is the source of truth. ApplyAI will only rewrite what you save here.",
  saved: "Profile saved.",
  save: "Save profile",
  saving: "Saving…",
} as const;

export const APPLY_SKILL_CATEGORY_LABELS: Record<
  (typeof APPLY_SKILL_CATEGORIES)[number],
  string
> = {
  language: "Language",
  framework: "Framework",
  tool: "Tool",
  domain: "Domain",
  soft: "Soft skill",
};

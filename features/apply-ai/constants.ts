import { APPLY_SKILL_CATEGORIES } from "@/schemas/apply-ai/profile.schema";

export const APPLY_AI_COPY = {
  productName: "ApplyAI",
  profileTitle: "Your resume",
  profileDescription:
    "Save your real details once. ApplyAI will only rewrite what you put here — never invent experience.",
  save: "Save resume",
  saving: "Saving…",
  saved: "Resume saved.",
  uploadTitle: "Upload PDF",
  uploadDescription:
    "We'll fill the fields below from your resume. Review them, then save. Nothing is stored until you save.",
  uploadPrompt: "Drop a PDF resume here, or browse.",
  browsePdf: "Browse PDF",
  readingPdf: "Reading resume…",
  filledFromPdf: "Fields filled from your PDF. Review them, then save.",
  newJobTitle: "New job",
  newJobDescription:
    "Paste the role. We'll tailor your saved resume to it — never invent experience.",
  jobSectionTitle: "The job",
  jobSectionDescription: "Title, company, and the posting as written.",
  jobTitleLabel: "Job title",
  jobCompanyLabel: "Company",
  jobDescriptionLabel: "Job description",
  jobDescriptionHint: "Paste the full posting.",
  needResume: "Save your resume first. ApplyAI only rewrites what you put there.",
  goToProfile: "Go to profile",
  profileLoadError: "Unable to load your resume.",
  tryAgain: "Try again",
  createCv: "Create CV",
  creatingCv: "Creating CV…",
  createCvError: "Unable to tailor a CV for that job. Try again.",
  cvTitle: "Tailored CV",
  cvDescription: "Built from your saved resume for",
  downloadPdf: "Download PDF",
  downloadingPdf: "Preparing PDF…",
  downloadPdfError: "Unable to create a PDF of your resume. Try again.",
  cvsTitle: "CVs",
  cvsDescription: "Tailored CVs stay here after you refresh.",
  cvsEmpty: "No CVs yet. Create one from a job posting.",
  goToNewJob: "New job",
  cvsLoadError: "Unable to load your CVs.",
  cvNotFound: "That CV is not in your list.",
  savedToCvs: "Saved. Open it anytime from CVs.",
  openInCvs: "Open in CVs",
} as const;

export const APPLY_SKILL_CATEGORY_LABELS: Record<
  (typeof APPLY_SKILL_CATEGORIES)[number],
  string
> = {
  language: "Languages",
  frontend: "Frontend",
  state: "State & Data",
  backend: "Backend",
  database: "Database",
  ai: "AI & Real-Time",
  payments: "Payments & Auth",
  framework: "Frameworks",
  tool: "Tools & Deployment",
  domain: "Domain",
  soft: "Soft Skills",
};

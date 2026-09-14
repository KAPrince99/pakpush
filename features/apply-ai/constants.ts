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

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
    "No applications yet. Job analysis will use this profile as the source of truth.",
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

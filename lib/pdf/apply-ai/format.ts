import {
  APPLY_SKILL_CATEGORIES,
  type ApplySkillCategory,
} from "@/schemas/apply-ai/profile.schema";
import type { ApplyTailoredCv } from "@/schemas/apply-ai/tailored-cv.schema";

const SKILL_CATEGORY_LABELS: Record<ApplySkillCategory, string> = {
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

export function formatCvLinkLabel(href: string) {
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^www\./i, "");
    const path = decodeURIComponent(url.pathname).replace(/\/+$/, "");
    return `${host}${path}`;
  } catch {
    return href.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  }
}

export function groupCvSkills(
  skills: Array<{ name: string; category: ApplySkillCategory }>,
) {
  const namesByCategory = new Map<ApplySkillCategory, string[]>();

  for (const skill of skills) {
    const names = namesByCategory.get(skill.category) ?? [];
    names.push(skill.name);
    namesByCategory.set(skill.category, names);
  }

  return APPLY_SKILL_CATEGORIES.flatMap((category) => {
    const names = namesByCategory.get(category);

    if (!names?.length) {
      return [];
    }

    return [{ category, label: SKILL_CATEGORY_LABELS[category], names }];
  });
}

export function formatCvMonthYear(value: string) {
  const match = value.trim().match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    return value.trim();
  }

  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return date.toLocaleString("en-US", { month: "short", year: "numeric" });
}

export function formatCvYearRange(start: string, end: string) {
  const from = start.trim().match(/^(\d{4})/)?.[1] ?? "";
  const to = end.trim().match(/^(\d{4})/)?.[1] ?? "";

  if (from && to) {
    return `${from} – ${to}`;
  }

  return from || to;
}

export function formatCvRange(
  start: string,
  end: string,
  isCurrent = false,
) {
  const from = start ? formatCvMonthYear(start) : "";
  const to = isCurrent ? "Present" : end ? formatCvMonthYear(end) : "";

  if (from && to) {
    return `${from} – ${to}`;
  }

  return from || to;
}

function filePart(value: string, maxLength = 40) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^\w]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLength);
}

export function applyCvFileName(cv: ApplyTailoredCv) {
  const parts = [
    filePart(cv.fullName, 60),
    filePart(cv.jobTitle),
    filePart(cv.company),
  ].filter(Boolean);

  return `${parts.join("_") || "CV"}.pdf`;
}

export function applyCoverLetterFileName(input: {
  fullName: string;
  jobTitle: string;
  company: string;
}) {
  const parts = [
    filePart(input.fullName, 60),
    "COVER_LETTER",
    filePart(input.jobTitle),
    filePart(input.company),
  ].filter(Boolean);

  return `${parts.join("_") || "COVER_LETTER"}.pdf`;
}

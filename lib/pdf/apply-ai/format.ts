import type { ApplyTailoredCv } from "@/schemas/apply-ai/tailored-cv.schema";

export function formatCvMonthYear(value: string) {
  const match = value.trim().match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    return value.trim();
  }

  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return date.toLocaleString("en-US", { month: "short", year: "numeric" });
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

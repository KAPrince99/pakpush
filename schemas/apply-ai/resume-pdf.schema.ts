import { z } from "zod";
import {
  APPLY_SKILL_CATEGORIES,
  type ApplyResumeFormValues,
} from "@/schemas/apply-ai/profile.schema";
import type { ApplyProfileDefaults } from "@/types/apply-ai";

export const APPLY_RESUME_PDF_MAX_BYTES = 8 * 1024 * 1024;

function isPdfFile(file: File) {
  const name = file.name.toLowerCase();
  return file.type === "application/pdf" || name.endsWith(".pdf");
}

export const applyResumePdfSchema = z
  .instanceof(File)
  .refine((file) => file.size > 0, "File is empty.")
  .refine(
    (file) => file.size <= APPLY_RESUME_PDF_MAX_BYTES,
    "PDF must be 8MB or smaller.",
  )
  .refine(isPdfFile, "Upload a PDF resume.");

const extractedText = z.string();

export const applyResumeExtractionSchema = z.object({
  fullName: extractedText.describe("Full name as written, or empty."),
  email: extractedText.describe("Email address as written, or empty."),
  phone: extractedText,
  location: extractedText,
  headline: extractedText.describe("Current title or headline, or empty."),
  professionalSummary: extractedText.describe(
    "Summary text copied from the resume, or empty. Do not write a new summary.",
  ),
  linkedinUrl: extractedText,
  githubUrl: extractedText,
  portfolioUrl: extractedText,
  websiteUrl: extractedText,
  skills: z.array(
    z.object({
      name: extractedText,
      category: z.enum(APPLY_SKILL_CATEGORIES),
    }),
  ),
  experiences: z.array(
    z.object({
      company: extractedText,
      title: extractedText,
      location: extractedText,
      startDate: extractedText.describe("YYYY-MM if known, otherwise empty."),
      endDate: extractedText.describe(
        "YYYY-MM if known, otherwise empty. Use empty when the role is current.",
      ),
      isCurrent: z.boolean(),
      bullets: z.array(extractedText).max(12),
    }),
  ),
  projects: z.array(
    z.object({
      name: extractedText,
      description: extractedText,
      technologies: z.array(extractedText).max(20),
      bullets: z.array(extractedText).max(8),
    }),
  ),
  education: z.array(
    z.object({
      institution: extractedText,
      degree: extractedText,
      field: extractedText,
      startDate: extractedText.describe("YYYY-MM if known, otherwise empty."),
      endDate: extractedText.describe("YYYY-MM if known, otherwise empty."),
    }),
  ),
  certifications: z.array(
    z.object({
      name: extractedText,
      issuer: extractedText,
      issuedOn: extractedText.describe("YYYY-MM if known, otherwise empty."),
    }),
  ),
});

export type ApplyResumeExtraction = z.infer<typeof applyResumeExtractionSchema>;

function monthYearOrEmpty(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{4})[/-](\d{2})$/);
  return match ? `${match[1]}-${match[2]}` : "";
}

function isPresentLabel(value: string) {
  return /^(present|current|now|ongoing)$/i.test(value.trim());
}

function urlOrEmpty(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^(www\.|linkedin\.com|github\.com)/i.test(trimmed)
      ? `https://${trimmed}`
      : "";

  if (!withScheme || withScheme.length > 300) {
    return "";
  }

  return withScheme;
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function formValuesFromExtraction(
  extracted: ApplyResumeExtraction,
  defaults: ApplyProfileDefaults,
): ApplyResumeFormValues {
  const email = isEmail(extracted.email) ? extracted.email.trim() : defaults.email;
  const fullName = extracted.fullName.trim() || defaults.fullName || "";

  return {
    fullName,
    email,
    phone: extracted.phone.trim().slice(0, 40),
    location: extracted.location.trim().slice(0, 120),
    headline: extracted.headline.trim().slice(0, 160),
    professionalSummary: extracted.professionalSummary.trim().slice(0, 4000),
    linkedinUrl: urlOrEmpty(extracted.linkedinUrl),
    githubUrl: urlOrEmpty(extracted.githubUrl),
    portfolioUrl: urlOrEmpty(extracted.portfolioUrl),
    websiteUrl: urlOrEmpty(extracted.websiteUrl),
    skills: extracted.skills
      .map((skill) => ({
        id: crypto.randomUUID(),
        name: skill.name.trim().slice(0, 80),
        category: skill.category,
      }))
      .filter((skill) => skill.name.length > 0),
    experiences: extracted.experiences
      .map((item) => {
        const isCurrent = item.isCurrent || isPresentLabel(item.endDate);
        return {
          id: crypto.randomUUID(),
          company: item.company.trim().slice(0, 160),
          title: item.title.trim().slice(0, 160),
          location: item.location.trim().slice(0, 160),
          startDate: monthYearOrEmpty(item.startDate),
          endDate: isCurrent ? "" : monthYearOrEmpty(item.endDate),
          isCurrent,
          bulletsText: item.bullets
            .map((bullet) => bullet.trim())
            .filter(Boolean)
            .join("\n"),
        };
      })
      .filter((item) => item.company || item.title),
    projects: extracted.projects
      .map((item) => ({
        id: crypto.randomUUID(),
        name: item.name.trim().slice(0, 160),
        description: item.description.trim().slice(0, 500),
        technologiesText: item.technologies
          .map((tech) => tech.trim())
          .filter(Boolean)
          .join(", "),
        bulletsText: item.bullets
          .map((bullet) => bullet.trim())
          .filter(Boolean)
          .join("\n"),
      }))
      .filter((item) => item.name.length > 0),
    education: extracted.education
      .map((item) => ({
        id: crypto.randomUUID(),
        institution: item.institution.trim().slice(0, 160),
        degree: item.degree.trim().slice(0, 160),
        field: item.field.trim().slice(0, 160),
        startDate: monthYearOrEmpty(item.startDate),
        endDate: monthYearOrEmpty(item.endDate),
      }))
      .filter((item) => item.institution.length > 0),
    certifications: extracted.certifications
      .map((item) => ({
        id: crypto.randomUUID(),
        name: item.name.trim().slice(0, 160),
        issuer: item.issuer.trim().slice(0, 160),
        issuedOn: monthYearOrEmpty(item.issuedOn),
      }))
      .filter((item) => item.name.length > 0),
  };
}

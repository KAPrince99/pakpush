import { z } from "zod";

export const APPLY_SKILL_CATEGORIES = [
  "language",
  "frontend",
  "state",
  "backend",
  "database",
  "ai",
  "payments",
  "framework",
  "tool",
  "domain",
  "soft",
] as const;

export type ApplySkillCategory = (typeof APPLY_SKILL_CATEGORIES)[number];

const optionalText = z.string().trim();

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (value) => value === "" || /^https?:\/\/.+/i.test(value),
    "Enter a URL starting with http:// or https://.",
  );

const monthYear = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^\d{4}-\d{2}$/.test(value),
    "Use YYYY-MM.",
  );

function lines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function csv(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export const applyResumeSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(120),
  email: z.string().trim().min(1, "Enter your email.").email("Enter a valid email."),
  phone: optionalText.max(40),
  location: optionalText.max(120),
  headline: optionalText.max(160),
  professionalSummary: optionalText.max(4000),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  portfolioUrl: optionalUrl,
  websiteUrl: optionalUrl,
  skills: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string().trim().min(1, "Enter a skill.").max(80),
      category: z.enum(APPLY_SKILL_CATEGORIES),
    }),
  ),
  experiences: z.array(
    z.object({
      id: z.string().uuid(),
      company: z.string().trim().min(1, "Enter the company.").max(160),
      title: z.string().trim().min(1, "Enter the title.").max(160),
      location: optionalText.max(160),
      startDate: monthYear,
      endDate: monthYear,
      isCurrent: z.boolean(),
      bullets: z.array(z.string().trim().min(1).max(500)).max(12),
    }),
  ),
  projects: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string().trim().min(1, "Enter the project name.").max(160),
      description: optionalText.max(500),
      technologies: z.array(z.string().trim().min(1).max(60)).max(20),
      bullets: z.array(z.string().trim().min(1).max(500)).max(8),
    }),
  ),
  education: z.array(
    z.object({
      id: z.string().uuid(),
      institution: z.string().trim().min(1, "Enter the institution.").max(160),
      degree: optionalText.max(160),
      field: optionalText.max(160),
      startDate: monthYear,
      endDate: monthYear,
    }),
  ),
  certifications: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string().trim().min(1, "Enter the certification.").max(160),
      issuer: optionalText.max(160),
      issuedOn: monthYear,
    }),
  ),
});

export type ApplyResume = z.infer<typeof applyResumeSchema>;

export const applyResumeFormSchema = applyResumeSchema.extend({
  skills: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string().trim(),
      category: z.enum(APPLY_SKILL_CATEGORIES),
    }),
  ),
  experiences: z.array(
    z.object({
      id: z.string().uuid(),
      company: z.string().trim(),
      title: z.string().trim(),
      location: optionalText,
      startDate: monthYear,
      endDate: monthYear,
      isCurrent: z.boolean(),
      bulletsText: z.string(),
    }),
  ),
  projects: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string().trim(),
      description: optionalText,
      technologiesText: z.string(),
      bulletsText: z.string(),
    }),
  ),
  education: z.array(
    z.object({
      id: z.string().uuid(),
      institution: z.string().trim(),
      degree: optionalText,
      field: optionalText,
      startDate: monthYear,
      endDate: monthYear,
    }),
  ),
  certifications: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string().trim(),
      issuer: optionalText,
      issuedOn: monthYear,
    }),
  ),
});

export type ApplyResumeFormValues = z.infer<typeof applyResumeFormSchema>;

export function resumeFromFormValues(
  values: ApplyResumeFormValues,
): ApplyResume {
  return applyResumeSchema.parse({
    ...values,
    skills: values.skills.filter((skill) => skill.name.trim().length > 0),
    experiences: values.experiences
      .filter((item) => item.company.trim() && item.title.trim())
      .map((item) => ({
        ...item,
        bullets: lines(item.bulletsText),
      })),
    projects: values.projects
      .filter((item) => item.name.trim().length > 0)
      .map((item) => ({
        ...item,
        technologies: csv(item.technologiesText),
        bullets: lines(item.bulletsText),
      })),
    education: values.education.filter((item) => item.institution.trim()),
    certifications: values.certifications.filter((item) => item.name.trim()),
  });
}

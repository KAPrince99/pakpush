import { z } from "zod";

export const APPLY_SKILL_CATEGORIES = [
  "language",
  "framework",
  "tool",
  "domain",
  "soft",
] as const;

export const applySkillCategorySchema = z.enum(APPLY_SKILL_CATEGORIES);

const monthSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}$/, "Use YYYY-MM.");

const optionalMonthSchema = z.union([
  z.literal(""),
  monthSchema,
]);

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (value) => value === "" || /^https?:\/\/.+/i.test(value),
    "Enter a URL starting with http:// or https://.",
  );

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function linesToList(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
}

function csvToList(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

const rowIdSchema = z.string().uuid();

export const applyProfileSkillFormSchema = z.object({
  id: rowIdSchema,
  name: z.string().trim().min(1, "Enter a skill.").max(80),
  category: applySkillCategorySchema,
});

export const applyProfileExperienceFormSchema = z.object({
  id: rowIdSchema,
  company: z.string().trim().min(1, "Enter a company.").max(120),
  title: z.string().trim().min(1, "Enter a title.").max(120),
  location: z.string().trim().max(120),
  startDate: optionalMonthSchema,
  endDate: optionalMonthSchema,
  isCurrent: z.boolean(),
  bullets: z.string().max(8000),
});

export const applyProfileProjectFormSchema = z.object({
  id: rowIdSchema,
  name: z.string().trim().min(1, "Enter a project name.").max(120),
  description: z.string().trim().max(2000),
  url: optionalHttpUrlSchema,
  technologies: z.string().max(1000),
  bullets: z.string().max(8000),
});

export const applyProfileEducationFormSchema = z.object({
  id: rowIdSchema,
  institution: z.string().trim().min(1, "Enter an institution.").max(160),
  degree: z.string().trim().max(120),
  field: z.string().trim().max(120),
  startDate: optionalMonthSchema,
  endDate: optionalMonthSchema,
});

export const applyProfileCertificationFormSchema = z.object({
  id: rowIdSchema,
  name: z.string().trim().min(1, "Enter a certification.").max(160),
  issuer: z.string().trim().max(160),
  issuedOn: optionalMonthSchema,
  url: optionalHttpUrlSchema,
});

export const applyProfileFormSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(120),
  email: z.string().trim().min(1, "Enter your email.").email("Enter a valid email."),
  phone: z.string().trim().max(40),
  location: z.string().trim().max(120),
  headline: z.string().trim().max(160),
  professionalSummary: z.string().trim().max(4000),
  linkedinUrl: optionalHttpUrlSchema,
  githubUrl: optionalHttpUrlSchema,
  portfolioUrl: optionalHttpUrlSchema,
  websiteUrl: optionalHttpUrlSchema,
  sourceCvText: z.string().max(20000),
  skills: z.array(applyProfileSkillFormSchema),
  experiences: z.array(applyProfileExperienceFormSchema),
  projects: z.array(applyProfileProjectFormSchema),
  education: z.array(applyProfileEducationFormSchema),
  certifications: z.array(applyProfileCertificationFormSchema),
});

export type ApplyProfileFormValues = z.infer<typeof applyProfileFormSchema>;

export const saveApplyProfileSchema = applyProfileFormSchema.transform(
  (value) => ({
    fullName: value.fullName,
    email: value.email,
    phone: emptyToNull(value.phone),
    location: emptyToNull(value.location),
    headline: emptyToNull(value.headline),
    professionalSummary: emptyToNull(value.professionalSummary),
    linkedinUrl: emptyToNull(value.linkedinUrl),
    githubUrl: emptyToNull(value.githubUrl),
    portfolioUrl: emptyToNull(value.portfolioUrl),
    websiteUrl: emptyToNull(value.websiteUrl),
    sourceCvText: emptyToNull(value.sourceCvText),
    skills: value.skills.map((skill, index) => ({
      id: skill.id,
      name: skill.name,
      category: skill.category,
      sortOrder: index,
    })),
    experiences: value.experiences.map((experience, index) => ({
      id: experience.id,
      company: experience.company,
      title: experience.title,
      location: emptyToNull(experience.location),
      startDate: emptyToNull(experience.startDate),
      endDate: experience.isCurrent ? null : emptyToNull(experience.endDate),
      isCurrent: experience.isCurrent,
      bullets: linesToList(experience.bullets),
      sortOrder: index,
    })),
    projects: value.projects.map((project, index) => ({
      id: project.id,
      name: project.name,
      description: emptyToNull(project.description),
      url: emptyToNull(project.url),
      technologies: csvToList(project.technologies),
      bullets: linesToList(project.bullets),
      sortOrder: index,
    })),
    education: value.education.map((item, index) => ({
      id: item.id,
      institution: item.institution,
      degree: emptyToNull(item.degree),
      field: emptyToNull(item.field),
      startDate: emptyToNull(item.startDate),
      endDate: emptyToNull(item.endDate),
      sortOrder: index,
    })),
    certifications: value.certifications.map((item, index) => ({
      id: item.id,
      name: item.name,
      issuer: emptyToNull(item.issuer),
      issuedOn: emptyToNull(item.issuedOn),
      url: emptyToNull(item.url),
      sortOrder: index,
    })),
  }),
);

export type SaveApplyProfileInput = z.output<typeof saveApplyProfileSchema>;

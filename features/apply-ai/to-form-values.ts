import type { ApplyProfile, ApplyProfileDefaults } from "@/types/apply-ai";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

function listToLines(values: string[]): string {
  return values.join("\n");
}

function listToCsv(values: string[]): string {
  return values.join(", ");
}

export const EMPTY_APPLY_PROFILE_FORM: ApplyProfileFormValues = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  headline: "",
  professionalSummary: "",
  linkedinUrl: "",
  githubUrl: "",
  portfolioUrl: "",
  websiteUrl: "",
  sourceCvText: "",
  skills: [],
  experiences: [],
  projects: [],
  education: [],
  certifications: [],
};

export function toApplyProfileFormValues(
  profile: ApplyProfile | null,
  defaults: ApplyProfileDefaults,
): ApplyProfileFormValues {
  if (!profile) {
    return {
      ...EMPTY_APPLY_PROFILE_FORM,
      fullName: defaults.fullName ?? "",
      email: defaults.email,
    };
  }

  return {
    fullName: profile.full_name ?? defaults.fullName ?? "",
    email: profile.email ?? defaults.email,
    phone: profile.phone ?? "",
    location: profile.location ?? "",
    headline: profile.headline ?? "",
    professionalSummary: profile.professional_summary ?? "",
    linkedinUrl: profile.linkedin_url ?? "",
    githubUrl: profile.github_url ?? "",
    portfolioUrl: profile.portfolio_url ?? "",
    websiteUrl: profile.website_url ?? "",
    sourceCvText: profile.source_cv_text ?? "",
    skills: profile.skills.map((skill) => ({
      id: skill.id,
      name: skill.name,
      category: skill.category,
    })),
    experiences: profile.experiences.map((experience) => ({
      id: experience.id,
      company: experience.company,
      title: experience.title,
      location: experience.location ?? "",
      startDate: experience.start_date ?? "",
      endDate: experience.end_date ?? "",
      isCurrent: experience.is_current,
      bullets: listToLines(experience.bullets),
    })),
    projects: profile.projects.map((project) => ({
      id: project.id,
      name: project.name,
      description: project.description ?? "",
      url: project.url ?? "",
      technologies: listToCsv(project.technologies),
      bullets: listToLines(project.bullets),
    })),
    education: profile.education.map((item) => ({
      id: item.id,
      institution: item.institution,
      degree: item.degree ?? "",
      field: item.field ?? "",
      startDate: item.start_date ?? "",
      endDate: item.end_date ?? "",
    })),
    certifications: profile.certifications.map((item) => ({
      id: item.id,
      name: item.name,
      issuer: item.issuer ?? "",
      issuedOn: item.issued_on ?? "",
      url: item.url ?? "",
    })),
  };
}

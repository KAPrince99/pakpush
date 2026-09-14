import type { ApplyResume, ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";
import type { ApplyProfileDefaults } from "@/types/apply-ai";

export function toApplyResumeFormValues(
  resume: ApplyResume | null,
  defaults: ApplyProfileDefaults,
): ApplyResumeFormValues {
  if (!resume) {
    return {
      fullName: defaults.fullName ?? "",
      email: defaults.email,
      phone: "",
      location: "",
      headline: "",
      professionalSummary: "",
      linkedinUrl: "",
      githubUrl: "",
      portfolioUrl: "",
      websiteUrl: "",
      skills: [],
      experiences: [],
      projects: [],
      education: [],
      certifications: [],
    };
  }

  return {
    fullName: resume.fullName,
    email: resume.email,
    phone: resume.phone,
    location: resume.location,
    headline: resume.headline,
    professionalSummary: resume.professionalSummary,
    linkedinUrl: resume.linkedinUrl,
    githubUrl: resume.githubUrl,
    portfolioUrl: resume.portfolioUrl,
    websiteUrl: resume.websiteUrl,
    skills: resume.skills,
    experiences: resume.experiences.map((item) => ({
      ...item,
      bulletsText: item.bullets.join("\n"),
    })),
    projects: resume.projects.map((item) => ({
      ...item,
      technologiesText: item.technologies.join(", "),
      bulletsText: item.bullets.join("\n"),
    })),
    education: resume.education,
    certifications: resume.certifications,
  };
}

import "server-only";

import type { ApplyJobFormValues } from "@/schemas/apply-ai/job.schema";
import type { ApplyResume } from "@/schemas/apply-ai/profile.schema";
import type {
  ApplyTailoredCv,
  ApplyTailoredCvDraft,
} from "@/schemas/apply-ai/tailored-cv.schema";

function uniqueIds(ids: string[]) {
  const seen = new Set<string>();
  return ids.filter((id) => {
    const trimmed = id.trim();
    if (!trimmed || seen.has(trimmed)) {
      return false;
    }
    seen.add(trimmed);
    return true;
  });
}

function cleanBullets(bullets: string[], max: number) {
  return bullets
    .map((bullet) => bullet.trim())
    .filter(Boolean)
    .slice(0, max);
}

function pickByIds<T extends { id: string }>(items: T[], ids: string[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return uniqueIds(ids)
    .map((id) => byId.get(id))
    .filter((item): item is T => Boolean(item));
}

export function groundTailoredCv(
  draft: ApplyTailoredCvDraft,
  resume: ApplyResume,
  job: ApplyJobFormValues,
): ApplyTailoredCv {
  const experiences = uniqueIds(draft.experiences.map((item) => item.id))
    .map((id) => {
      const source = resume.experiences.find((item) => item.id === id);
      if (!source) {
        return null;
      }

      const drafted = draft.experiences.find((item) => item.id === id);
      const bullets = cleanBullets(drafted?.bullets ?? [], 12);

      return {
        ...source,
        bullets: bullets.length > 0 ? bullets : source.bullets,
      };
    })
    .filter((item): item is ApplyResume["experiences"][number] => Boolean(item));

  const projects = uniqueIds(draft.projects.map((item) => item.id))
    .map((id) => {
      const source = resume.projects.find((item) => item.id === id);
      if (!source) {
        return null;
      }

      const drafted = draft.projects.find((item) => item.id === id);
      const bullets = cleanBullets(drafted?.bullets ?? [], 8);

      return {
        ...source,
        bullets: bullets.length > 0 ? bullets : source.bullets,
      };
    })
    .filter((item): item is ApplyResume["projects"][number] => Boolean(item));

  const skills = pickByIds(resume.skills, draft.skillIds);
  const education = pickByIds(resume.education, draft.educationIds);
  const certifications = pickByIds(resume.certifications, draft.certificationIds);
  const headline = draft.headline.trim().slice(0, 160) || resume.headline;
  const professionalSummary =
    draft.professionalSummary.trim().slice(0, 4000) || resume.professionalSummary;

  return {
    jobTitle: job.title.trim(),
    company: job.company.trim(),
    fullName: resume.fullName,
    email: resume.email,
    phone: resume.phone,
    location: resume.location,
    headline,
    professionalSummary,
    linkedinUrl: resume.linkedinUrl,
    githubUrl: resume.githubUrl,
    portfolioUrl: resume.portfolioUrl,
    websiteUrl: resume.websiteUrl,
    skills: skills.length > 0 ? skills : resume.skills,
    experiences: experiences.length > 0 ? experiences : resume.experiences,
    projects: projects.length > 0 ? projects : resume.projects,
    education: education.length > 0 ? education : resume.education,
    certifications:
      certifications.length > 0 ? certifications : resume.certifications,
  };
}

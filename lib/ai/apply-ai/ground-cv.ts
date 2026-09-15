import "server-only";

import type { ApplyJobFormValues } from "@/schemas/apply-ai/job.schema";
import type { ApplyResume } from "@/schemas/apply-ai/profile.schema";
import {
  APPLY_CV_MAX_EXPERIENCE_BULLETS,
  APPLY_CV_MAX_PROJECT_BULLETS,
  type ApplyTailoredCv,
  type ApplyTailoredCvDraft,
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
    .map((bullet) => bullet.replace(/^[•\-\u2022]\s*/, "").trim())
    .filter((bullet) => bullet.length > 0)
    .slice(0, max);
}

function pickByIds<T extends { id: string }>(items: T[], ids: string[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return uniqueIds(ids)
    .map((id) => byId.get(id))
    .filter((item): item is T => Boolean(item));
}

function normalizeTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function groundedHeadline(
  draftHeadline: string,
  sourceHeadline: string,
  jobTitle: string,
) {
  let headline = draftHeadline.trim().slice(0, 160);

  if (!headline) {
    return sourceHeadline;
  }

  if (normalizeTitle(headline) === normalizeTitle(jobTitle)) {
    headline = headline.replace(/\(\s*Applied\s+AI\s*\)/gi, "(AI)").trim();
    if (normalizeTitle(headline) === normalizeTitle(jobTitle)) {
      return sourceHeadline;
    }
  }

  return headline;
}

function skillsFromSelectedWork(
  resume: ApplyResume,
  experiences: ApplyResume["experiences"],
  projects: ApplyResume["projects"],
) {
  const haystack = [
    ...experiences.flatMap((item) => item.bullets),
    ...projects.flatMap((item) => [
      item.description,
      ...item.technologies,
      ...item.bullets,
    ]),
  ]
    .join(" ")
    .toLowerCase();

  return resume.skills.filter((skill) =>
    haystack.includes(skill.name.trim().toLowerCase()),
  );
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
      const bullets = cleanBullets(
        drafted?.bullets ?? [],
        APPLY_CV_MAX_EXPERIENCE_BULLETS,
      );

      return {
        ...source,
        bullets:
          bullets.length > 0
            ? bullets
            : cleanBullets(source.bullets, APPLY_CV_MAX_EXPERIENCE_BULLETS),
      };
    })
    .filter((item): item is ApplyResume["experiences"][number] =>
      Boolean(item),
    );

  const projects = uniqueIds(draft.projects.map((item) => item.id))
    .map((id) => {
      const source = resume.projects.find((item) => item.id === id);
      if (!source) {
        return null;
      }

      const drafted = draft.projects.find((item) => item.id === id);
      const bullets = cleanBullets(
        drafted?.bullets ?? [],
        APPLY_CV_MAX_PROJECT_BULLETS,
      );

      return {
        ...source,
        bullets:
          bullets.length > 0
            ? bullets
            : cleanBullets(source.bullets, APPLY_CV_MAX_PROJECT_BULLETS),
      };
    })
    .filter((item): item is ApplyResume["projects"][number] => Boolean(item));

  const selectedSkills = pickByIds(resume.skills, draft.skillIds);
  const mentionedSkills = skillsFromSelectedWork(resume, experiences, projects);
  const skills = [
    ...new Map(
      [...selectedSkills, ...mentionedSkills].map((skill) => [skill.id, skill]),
    ).values(),
  ];
  const education = pickByIds(resume.education, draft.educationIds);
  const certifications = pickByIds(
    resume.certifications,
    draft.certificationIds,
  );
  const headline = groundedHeadline(draft.headline, resume.headline, job.title);
  const professionalSummary =
    draft.professionalSummary.trim().slice(0, 4000) ||
    resume.professionalSummary;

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
    skills,
    experiences,
    projects,
    education,
    certifications,
  };
}

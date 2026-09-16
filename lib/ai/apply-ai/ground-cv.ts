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

const ALLOWED_HEADLINE_IDENTITIES = new Set([
  "frontend engineer",
  "full stack engineer",
  "software engineer",
  "software engineer ai",
]);

function headlineIdentity(headline: string) {
  return normalizeTitle(headline.split("·")[0] ?? "");
}

function isAllowedHeadlineIdentity(headline: string) {
  return ALLOWED_HEADLINE_IDENTITIES.has(headlineIdentity(headline));
}

function isFrontendRole(jobTitle: string) {
  const job = normalizeTitle(jobTitle);
  return /\bfront end\b/.test(job) && !/\bfull stack\b/.test(job);
}

function isFullStackRole(jobTitle: string) {
  return /\bfull stack\b/.test(normalizeTitle(jobTitle));
}

function isAppliedAiRole(jobTitle: string) {
  const job = normalizeTitle(jobTitle);
  return (
    /\bapplied ai\b/.test(job) ||
    /\bai product\b/.test(job) ||
    (/\bsoftware engineer\b/.test(job) && /\bai\b/.test(job))
  );
}

function isFrontendFocusedFullStack(headline: string) {
  const head = headlineIdentity(headline);
  return head.includes("frontend focused") && head.includes("full stack");
}

function headlineCopiesJobTitle(headline: string, jobTitle: string) {
  if (isAllowedHeadlineIdentity(headline)) {
    return false;
  }

  const head = headlineIdentity(headline);
  const job = normalizeTitle(jobTitle);

  if (!head || !job) {
    return false;
  }

  return head === job || head.startsWith(`${job} `) || job.startsWith(`${head} `);
}

function fallbackHeadline(sourceHeadline: string, jobTitle: string) {
  if (isFrontendRole(jobTitle)) {
    return "Frontend Engineer";
  }

  if (isFullStackRole(jobTitle)) {
    return "Full-Stack Engineer";
  }

  if (isAppliedAiRole(jobTitle)) {
    return "Software Engineer (AI)";
  }

  return sourceHeadline;
}

function groundedHeadline(
  draftHeadline: string,
  sourceHeadline: string,
  jobTitle: string,
) {
  const headline = draftHeadline.trim().slice(0, 160);

  if (isFrontendRole(jobTitle)) {
    if (
      headline &&
      isAllowedHeadlineIdentity(headline) &&
      headlineIdentity(headline) === "frontend engineer"
    ) {
      return headline;
    }

    return "Frontend Engineer";
  }

  if (isFullStackRole(jobTitle) && isFrontendFocusedFullStack(headline)) {
    return "Full-Stack Engineer";
  }

  if (!headline || headlineCopiesJobTitle(headline, jobTitle)) {
    return fallbackHeadline(sourceHeadline, jobTitle);
  }

  return headline;
}

function isFrontendFocusedWording(text: string) {
  return /frontend[\s\-–—]*focused/i.test(text);
}

function stripFrontendFocusedWording(text: string) {
  return text
    .replace(/\bfrontend[\s\-–—]*focused\s+full[\s\-–—]*stack engineer/gi, "Full-Stack Engineer")
    .replace(/\bfrontend[\s\-–—]*focused\s+/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function rewriteFrontendFocusedOpener(text: string, jobTitle: string) {
  if (!isFrontendFocusedWording(text)) {
    return text;
  }

  if (isFrontendRole(jobTitle)) {
    return text
      .replace(
        /\bfrontend[\s\-–—]*focused\s+full[\s\-–—]*stack engineer/gi,
        "Frontend Engineer",
      )
      .replace(/\bfrontend[\s\-–—]*focused\s+/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  if (isFullStackRole(jobTitle)) {
    return stripFrontendFocusedWording(text);
  }

  return text;
}

function groundedSummary(draft: string, source: string, jobTitle: string) {
  let text = draft.trim().slice(0, 4000);

  if (!text) {
    text = source;
  } else {
    const filler =
      /proven ability|expertise in|successfully shipped|passionate about|proven track record|operational efficiency/i;

    if (filler.test(text) && !/\d+\+?\s*users/i.test(text)) {
      text = source;
    }
  }

  const rewritten = rewriteFrontendFocusedOpener(text, jobTitle);
  return rewritten || text;
}

function mergeSkills(resume: ApplyResume, skillIds: string[]) {
  const selected = pickByIds(resume.skills, skillIds);
  const selectedIds = new Set(selected.map((skill) => skill.id));
  const rest = resume.skills.filter((skill) => !selectedIds.has(skill.id));
  return [...selected, ...rest];
}

function sortExperiences(items: ApplyResume["experiences"]) {
  return [...items].sort((left, right) => {
    if (left.isCurrent !== right.isCurrent) {
      return left.isCurrent ? -1 : 1;
    }

    return (right.startDate || "").localeCompare(left.startDate || "");
  });
}

function groundExperiences(
  draft: ApplyTailoredCvDraft,
  resume: ApplyResume,
): ApplyResume["experiences"] {
  const draftedById = new Map(draft.experiences.map((item) => [item.id, item]));

  const grounded = resume.experiences.map((source) => {
    const drafted = draftedById.get(source.id);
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
  });

  return sortExperiences(grounded);
}

export function groundTailoredCv(
  draft: ApplyTailoredCvDraft,
  resume: ApplyResume,
  job: ApplyJobFormValues,
): ApplyTailoredCv {
  const experiences = groundExperiences(draft, resume);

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

  const skills = mergeSkills(resume, draft.skillIds);
  const selectedEducation = pickByIds(resume.education, draft.educationIds);
  const education =
    selectedEducation.length > 0 ? selectedEducation : resume.education;
  const certifications = pickByIds(
    resume.certifications,
    draft.certificationIds,
  );
  const headline = groundedHeadline(draft.headline, resume.headline, job.title);
  const professionalSummary = groundedSummary(
    draft.professionalSummary,
    resume.professionalSummary,
    job.title,
  );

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

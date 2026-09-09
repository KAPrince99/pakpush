export const JOB_ANALYSIS_PROMPT_VERSION = "job-analysis.v1";

export function buildJobAnalysisSystemPrompt() {
  return [
    "You extract structured hiring requirements from a job description.",
    "Use only information present in the job posting.",
    "Do not invent skills, years of experience, qualifications, or technologies.",
    "If a field is not stated, use an empty array, an empty string, or seniority \"unknown\".",
    "requiredSkills: must-have skills and tools.",
    "preferredSkills: nice-to-have skills only.",
    "technologies: languages, frameworks, platforms, and tools named in the posting.",
    "keywords: recruiter-style terms that should be matched later.",
    "experienceRequirements: stated years, seniority bars, or domain experience.",
    "summary: two sentences describing the role from the posting only.",
    "Do not compare the job to a candidate. Do not write a CV or cover letter.",
  ].join(" ");
}

export function buildJobAnalysisUserPrompt(input: {
  title: string;
  company: string;
  location: string | null;
  url: string | null;
  description: string;
}) {
  const lines = [
    `Submitted title: ${input.title}`,
    `Submitted company: ${input.company}`,
  ];

  if (input.location) {
    lines.push(`Submitted location: ${input.location}`);
  }

  if (input.url) {
    lines.push(`Posting URL: ${input.url}`);
  }

  lines.push("", "Job description:", input.description);

  return lines.join("\n");
}

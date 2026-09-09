import type { JobAnalysisContent } from "@/schemas/apply-ai/job-analysis.schema";
import type { Database } from "@/types/database";

export type ApplySkillCategory =
  Database["public"]["Enums"]["apply_skill_category"];

export type ApplyProfileRecord =
  Database["public"]["Tables"]["apply_profiles"]["Row"];
export type ApplyProfileInsert =
  Database["public"]["Tables"]["apply_profiles"]["Insert"];

export type ApplyExperienceRecord =
  Database["public"]["Tables"]["apply_experiences"]["Row"];
export type ApplyExperienceInsert =
  Database["public"]["Tables"]["apply_experiences"]["Insert"];

export type ApplyProjectRecord =
  Database["public"]["Tables"]["apply_projects"]["Row"];
export type ApplyProjectInsert =
  Database["public"]["Tables"]["apply_projects"]["Insert"];

export type ApplySkillRecord =
  Database["public"]["Tables"]["apply_skills"]["Row"];
export type ApplySkillInsert =
  Database["public"]["Tables"]["apply_skills"]["Insert"];

export type ApplyEducationRecord =
  Database["public"]["Tables"]["apply_education"]["Row"];
export type ApplyEducationInsert =
  Database["public"]["Tables"]["apply_education"]["Insert"];

export type ApplyCertificationRecord =
  Database["public"]["Tables"]["apply_certifications"]["Row"];
export type ApplyCertificationInsert =
  Database["public"]["Tables"]["apply_certifications"]["Insert"];

export type ApplyProfile = ApplyProfileRecord & {
  experiences: ApplyExperienceRecord[];
  projects: ApplyProjectRecord[];
  skills: ApplySkillRecord[];
  education: ApplyEducationRecord[];
  certifications: ApplyCertificationRecord[];
};

export type ApplyProfileDefaults = {
  fullName: string | null;
  email: string;
};

export type ApplyProfileQueryResult = {
  profile: ApplyProfile | null;
  defaults: ApplyProfileDefaults;
};

export type ApplyJobRecord = Database["public"]["Tables"]["apply_jobs"]["Row"];
export type ApplyJobInsert =
  Database["public"]["Tables"]["apply_jobs"]["Insert"];

export type ApplyApplicationRecord =
  Database["public"]["Tables"]["apply_applications"]["Row"];
export type ApplyApplicationInsert =
  Database["public"]["Tables"]["apply_applications"]["Insert"];

export type ApplyJobAnalysisRecord =
  Database["public"]["Tables"]["apply_job_analyses"]["Row"];
export type ApplyJobAnalysisInsert =
  Database["public"]["Tables"]["apply_job_analyses"]["Insert"];

export type ApplyApplicationStatus =
  Database["public"]["Enums"]["apply_application_status"];

export type ApplyJobAnalysis = {
  id: string;
  model: string;
  promptVersion: string;
  createdAt: string;
  content: JobAnalysisContent;
};

export type ApplyApplicationWorkspace = {
  id: string;
  status: ApplyApplicationStatus;
  notes: string;
  createdAt: string;
  job: {
    id: string;
    title: string;
    company: string;
    location: string | null;
    url: string | null;
    description: string;
  };
  analysis: ApplyJobAnalysis | null;
};

export type ApplyApplicationListItem = {
  id: string;
  status: ApplyApplicationStatus;
  createdAt: string;
  title: string;
  company: string;
  hasAnalysis: boolean;
};

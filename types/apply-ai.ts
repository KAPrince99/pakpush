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

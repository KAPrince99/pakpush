import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import type { SaveApplyProfileInput } from "@/schemas/apply-ai/profile.schema";
import type {
  ApplyCertificationInsert,
  ApplyCertificationRecord,
  ApplyEducationInsert,
  ApplyEducationRecord,
  ApplyExperienceInsert,
  ApplyExperienceRecord,
  ApplyProfile,
  ApplyProfileInsert,
  ApplyProfileRecord,
  ApplyProjectInsert,
  ApplyProjectRecord,
  ApplySkillInsert,
  ApplySkillRecord,
} from "@/types/apply-ai";

const PROFILE_COLUMNS =
  "id, user_id, full_name, email, phone, location, headline, professional_summary, linkedin_url, github_url, portfolio_url, website_url, source_cv_text, created_at, updated_at";

const EXPERIENCE_COLUMNS =
  "id, user_id, profile_id, company, title, location, start_date, end_date, is_current, bullets, sort_order, created_at, updated_at";

const PROJECT_COLUMNS =
  "id, user_id, profile_id, name, description, url, technologies, bullets, sort_order, created_at, updated_at";

const SKILL_COLUMNS =
  "id, user_id, profile_id, name, category, sort_order, created_at, updated_at";

const EDUCATION_COLUMNS =
  "id, user_id, profile_id, institution, degree, field, start_date, end_date, sort_order, created_at, updated_at";

const CERTIFICATION_COLUMNS =
  "id, user_id, profile_id, name, issuer, issued_on, url, sort_order, created_at, updated_at";

type OwnedTable =
  | "apply_experiences"
  | "apply_projects"
  | "apply_skills"
  | "apply_education"
  | "apply_certifications";

function nowIso() {
  return new Date().toISOString();
}

async function assertIdsOwnedOrNew(
  table: OwnedTable,
  userId: string,
  ids: string[],
) {
  if (ids.length === 0) {
    return;
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from(table)
    .select("id, user_id")
    .in("id", ids);

  if (error) {
    logServerError(error, `applyProfileService.assertIdsOwnedOrNew.${table}`);
    throw new AppError("Unable to save profile.", "INTERNAL", 500);
  }

  const foreign = (data ?? []).some((row) => row.user_id !== userId);

  if (foreign) {
    throw AppError.forbidden("You cannot update another user's profile.");
  }
}

async function deleteRemovedRows(
  table: OwnedTable,
  userId: string,
  profileId: string,
  keepIds: string[],
) {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from(table)
    .select("id")
    .eq("user_id", userId)
    .eq("profile_id", profileId);

  if (error) {
    logServerError(error, `applyProfileService.deleteRemovedRows.${table}`);
    throw new AppError("Unable to save profile.", "INTERNAL", 500);
  }

  const keep = new Set(keepIds);
  const toDelete = (data ?? [])
    .map((row) => row.id)
    .filter((id) => !keep.has(id));

  if (toDelete.length === 0) {
    return;
  }

  const { error: deleteError } = await supabase
    .from(table)
    .delete()
    .eq("user_id", userId)
    .in("id", toDelete);

  if (deleteError) {
    logServerError(deleteError, `applyProfileService.deleteRemovedRows.${table}`);
    throw new AppError("Unable to save profile.", "INTERNAL", 500);
  }
}

export async function getApplyProfileForUser(
  userId: string,
): Promise<ApplyProfile | null> {
  const supabase = createAdminSupabaseClient();

  const { data: profile, error } = await supabase
    .from("apply_profiles")
    .select(PROFILE_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "applyProfileService.getApplyProfileForUser");
    throw new AppError("Unable to load your profile.", "INTERNAL", 500);
  }

  if (!profile) {
    return null;
  }

  const profileRow = profile as ApplyProfileRecord;

  const [
    experiencesResult,
    projectsResult,
    skillsResult,
    educationResult,
    certificationsResult,
  ] = await Promise.all([
    supabase
      .from("apply_experiences")
      .select(EXPERIENCE_COLUMNS)
      .eq("profile_id", profileRow.id)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("apply_projects")
      .select(PROJECT_COLUMNS)
      .eq("profile_id", profileRow.id)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("apply_skills")
      .select(SKILL_COLUMNS)
      .eq("profile_id", profileRow.id)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("apply_education")
      .select(EDUCATION_COLUMNS)
      .eq("profile_id", profileRow.id)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("apply_certifications")
      .select(CERTIFICATION_COLUMNS)
      .eq("profile_id", profileRow.id)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
  ]);

  const nestedError =
    experiencesResult.error ??
    projectsResult.error ??
    skillsResult.error ??
    educationResult.error ??
    certificationsResult.error;

  if (nestedError) {
    logServerError(nestedError, "applyProfileService.getApplyProfileForUser.nested");
    throw new AppError("Unable to load your profile.", "INTERNAL", 500);
  }

  return {
    ...profileRow,
    experiences: (experiencesResult.data ?? []) as ApplyExperienceRecord[],
    projects: (projectsResult.data ?? []) as ApplyProjectRecord[],
    skills: (skillsResult.data ?? []) as ApplySkillRecord[],
    education: (educationResult.data ?? []) as ApplyEducationRecord[],
    certifications: (certificationsResult.data ?? []) as ApplyCertificationRecord[],
  };
}

export async function saveApplyProfileForUser(
  userId: string,
  input: SaveApplyProfileInput,
): Promise<ApplyProfile> {
  const supabase = createAdminSupabaseClient();
  const timestamp = nowIso();

  const existing = await getApplyProfileForUser(userId);

  const payload: ApplyProfileInsert = {
    ...(existing ? { id: existing.id } : {}),
    user_id: userId,
    full_name: input.fullName,
    email: input.email,
    phone: input.phone,
    location: input.location,
    headline: input.headline,
    professional_summary: input.professionalSummary,
    linkedin_url: input.linkedinUrl,
    github_url: input.githubUrl,
    portfolio_url: input.portfolioUrl,
    website_url: input.websiteUrl,
    source_cv_text: input.sourceCvText,
    updated_at: timestamp,
  };

  const { data: profile, error } = await supabase
    .from("apply_profiles")
    .upsert(payload, { onConflict: "user_id" })
    .select(PROFILE_COLUMNS)
    .single();

  if (error || !profile) {
    logServerError(error, "applyProfileService.saveApplyProfileForUser.profile");
    throw new AppError("Unable to save your profile.", "INTERNAL", 500);
  }

  const profileRow = profile as ApplyProfileRecord;
  const profileId = profileRow.id;

  await Promise.all([
    assertIdsOwnedOrNew(
      "apply_experiences",
      userId,
      input.experiences.map((item) => item.id),
    ),
    assertIdsOwnedOrNew(
      "apply_projects",
      userId,
      input.projects.map((item) => item.id),
    ),
    assertIdsOwnedOrNew(
      "apply_skills",
      userId,
      input.skills.map((item) => item.id),
    ),
    assertIdsOwnedOrNew(
      "apply_education",
      userId,
      input.education.map((item) => item.id),
    ),
    assertIdsOwnedOrNew(
      "apply_certifications",
      userId,
      input.certifications.map((item) => item.id),
    ),
  ]);

  const experiencePayload: ApplyExperienceInsert[] = input.experiences.map(
    (item) => ({
      id: item.id,
      user_id: userId,
      profile_id: profileId,
      company: item.company,
      title: item.title,
      location: item.location,
      start_date: item.startDate,
      end_date: item.endDate,
      is_current: item.isCurrent,
      bullets: item.bullets,
      sort_order: item.sortOrder,
      updated_at: timestamp,
    }),
  );

  const projectPayload: ApplyProjectInsert[] = input.projects.map((item) => ({
    id: item.id,
    user_id: userId,
    profile_id: profileId,
    name: item.name,
    description: item.description,
    url: item.url,
    technologies: item.technologies,
    bullets: item.bullets,
    sort_order: item.sortOrder,
    updated_at: timestamp,
  }));

  const skillPayload: ApplySkillInsert[] = input.skills.map((item) => ({
    id: item.id,
    user_id: userId,
    profile_id: profileId,
    name: item.name,
    category: item.category,
    sort_order: item.sortOrder,
    updated_at: timestamp,
  }));

  const educationPayload: ApplyEducationInsert[] = input.education.map(
    (item) => ({
      id: item.id,
      user_id: userId,
      profile_id: profileId,
      institution: item.institution,
      degree: item.degree,
      field: item.field,
      start_date: item.startDate,
      end_date: item.endDate,
      sort_order: item.sortOrder,
      updated_at: timestamp,
    }),
  );

  const certificationPayload: ApplyCertificationInsert[] =
    input.certifications.map((item) => ({
      id: item.id,
      user_id: userId,
      profile_id: profileId,
      name: item.name,
      issuer: item.issuer,
      issued_on: item.issuedOn,
      url: item.url,
      sort_order: item.sortOrder,
      updated_at: timestamp,
    }));

  if (experiencePayload.length > 0) {
    const { error: experienceError } = await supabase
      .from("apply_experiences")
      .upsert(experiencePayload);
    if (experienceError) {
      logServerError(experienceError, "applyProfileService.save.experiences");
      throw new AppError("Unable to save your experience.", "INTERNAL", 500);
    }
  }

  if (projectPayload.length > 0) {
    const { error: projectError } = await supabase
      .from("apply_projects")
      .upsert(projectPayload);
    if (projectError) {
      logServerError(projectError, "applyProfileService.save.projects");
      throw new AppError("Unable to save your projects.", "INTERNAL", 500);
    }
  }

  if (skillPayload.length > 0) {
    const { error: skillError } = await supabase
      .from("apply_skills")
      .upsert(skillPayload);
    if (skillError) {
      logServerError(skillError, "applyProfileService.save.skills");
      throw new AppError("Unable to save your skills.", "INTERNAL", 500);
    }
  }

  if (educationPayload.length > 0) {
    const { error: educationError } = await supabase
      .from("apply_education")
      .upsert(educationPayload);
    if (educationError) {
      logServerError(educationError, "applyProfileService.save.education");
      throw new AppError("Unable to save your education.", "INTERNAL", 500);
    }
  }

  if (certificationPayload.length > 0) {
    const { error: certificationError } = await supabase
      .from("apply_certifications")
      .upsert(certificationPayload);
    if (certificationError) {
      logServerError(
        certificationError,
        "applyProfileService.save.certifications",
      );
      throw new AppError("Unable to save your certifications.", "INTERNAL", 500);
    }
  }

  await Promise.all([
    deleteRemovedRows(
      "apply_experiences",
      userId,
      profileId,
      input.experiences.map((item) => item.id),
    ),
    deleteRemovedRows(
      "apply_projects",
      userId,
      profileId,
      input.projects.map((item) => item.id),
    ),
    deleteRemovedRows(
      "apply_skills",
      userId,
      profileId,
      input.skills.map((item) => item.id),
    ),
    deleteRemovedRows(
      "apply_education",
      userId,
      profileId,
      input.education.map((item) => item.id),
    ),
    deleteRemovedRows(
      "apply_certifications",
      userId,
      profileId,
      input.certifications.map((item) => item.id),
    ),
  ]);

  const saved = await getApplyProfileForUser(userId);

  if (!saved) {
    throw new AppError("Unable to load the saved profile.", "INTERNAL", 500);
  }

  return saved;
}

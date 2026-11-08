import "server-only";

import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  createProjectInputSchema,
  PROJECT_TOOLS,
  updateProjectNameInputSchema,
  type CreateProjectInput,
  type ProjectTool,
} from "@/schemas/projects/project.schema";
import type { Project, ProjectInsert } from "@/types/project";

const PROJECT_COLUMNS = "id, user_id, tool, name, created_at, updated_at";

const LIBRARY_PROJECT_TOOLS: readonly ProjectTool[] = PROJECT_TOOLS;

function nowIso() {
  return new Date().toISOString();
}

export async function createProject(
  userId: string,
  input: CreateProjectInput,
): Promise<Project> {
  const parsed = createProjectInputSchema.parse(input);
  const supabase = createAdminSupabaseClient();
  const payload: ProjectInsert = {
    user_id: userId,
    tool: parsed.tool,
    name: parsed.name,
  };

  const { data, error } = await supabase
    .from("projects")
    .insert(payload)
    .select(PROJECT_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "projectService.createProject");
    throw new AppError("Unable to create project.", "INTERNAL", 500);
  }

  return data;
}

export async function getProjectById(
  projectId: string,
  userId?: string,
): Promise<Project | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("projects")
    .select(PROJECT_COLUMNS)
    .eq("id", projectId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(error, "projectService.getProjectById");
    throw new AppError("Unable to load project.", "INTERNAL", 500);
  }

  return data;
}

function escapeIlikePattern(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export async function listProjectsForUser(
  userId: string,
  options: {
    limit: number;
    offset: number;
    tools?: readonly ProjectTool[];
    search?: string;
    sortBy?: "updated" | "created";
  },
): Promise<Project[]> {
  const tools = options.tools ?? LIBRARY_PROJECT_TOOLS;
  const sortBy = options.sortBy ?? "updated";
  const search = options.search?.trim();
  const supabase = createAdminSupabaseClient();
  let query = supabase
    .from("projects")
    .select(PROJECT_COLUMNS)
    .eq("user_id", userId)
    .in("tool", [...tools]);

  if (search) {
    query = query.ilike("name", `%${escapeIlikePattern(search)}%`);
  }

  if (sortBy === "created") {
    query = query
      .order("created_at", { ascending: false })
      .order("updated_at", { ascending: false });
  } else {
    query = query
      .order("updated_at", { ascending: false })
      .order("created_at", { ascending: false });
  }

  const { data, error } = await query.range(
    options.offset,
    options.offset + options.limit - 1,
  );

  if (error) {
    logServerError(error, "projectService.listProjectsForUser");
    throw new AppError("Unable to load projects.", "INTERNAL", 500);
  }

  return data ?? [];
}

/** Bumps activity so Library sorts re-generated projects to the top. */
export async function touchProjectUpdatedAt(
  projectId: string,
): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("projects")
    .update({ updated_at: nowIso() })
    .eq("id", projectId);

  if (error) {
    logServerError(error, "projectService.touchProjectUpdatedAt");
  }
}

export async function updateProjectName(
  userId: string,
  input: { projectId: string; name: string },
): Promise<Project> {
  const parsed = updateProjectNameInputSchema.parse(input);
  const existing = await getProjectById(parsed.projectId, userId);

  if (!existing) {
    throw AppError.notFound("Project not found.");
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("projects")
    .update({
      name: parsed.name,
      updated_at: nowIso(),
    })
    .eq("id", parsed.projectId)
    .eq("user_id", userId)
    .select(PROJECT_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "projectService.updateProjectName");
    throw new AppError("Unable to rename project.", "INTERNAL", 500);
  }

  return data;
}

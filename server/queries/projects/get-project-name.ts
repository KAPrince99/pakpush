"use server";

import { getProjectById } from "@/services/projects";
import { requireCurrentUser } from "@/services/users";

export async function getProjectNameQuery(projectId: string) {
  const user = await requireCurrentUser();
  const project = await getProjectById(projectId, user.id);

  return project?.name ?? null;
}

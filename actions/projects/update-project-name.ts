"use server";

import { runAction } from "@/lib/actions/run-action";
import { updateProjectNameInputSchema } from "@/schemas/projects/project.schema";
import { updateProjectName } from "@/services/projects";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { Project } from "@/types/project";

export async function updateProjectNameAction(
  input: { projectId: string; name: string },
): Promise<ActionResult<Project>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = updateProjectNameInputSchema.parse(input);

    return updateProjectName(user.id, parsed);
  }, "updateProjectNameAction");
}

import { z } from "zod";

export const PROJECT_TOOLS = [
  "image_reference",
  "on_model",
  "flat_lay",
  "virtual_try_on",
] as const;

export const PROJECT_NAME_MAX_LENGTH = 80;

export const projectIdSchema = z.string().uuid();

export const projectNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a project name.")
  .max(PROJECT_NAME_MAX_LENGTH, "Project name is too long.");

export const createProjectInputSchema = z.object({
  tool: z.enum(PROJECT_TOOLS),
  name: projectNameSchema,
});

export const updateProjectNameInputSchema = z.object({
  projectId: projectIdSchema,
  name: projectNameSchema,
});

export type ProjectTool = (typeof PROJECT_TOOLS)[number];
export type CreateProjectInput = z.infer<typeof createProjectInputSchema>;
export type UpdateProjectNameInput = z.infer<
  typeof updateProjectNameInputSchema
>;

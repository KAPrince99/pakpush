import { z } from "zod";

export const USER_MODEL_NAME_MAX_LENGTH = 40;

export const userModelNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a model name.")
  .max(USER_MODEL_NAME_MAX_LENGTH, `Name must be ${USER_MODEL_NAME_MAX_LENGTH} characters or fewer.`)
  .regex(
    /^[a-zA-Z0-9][a-zA-Z0-9 _-]*$/,
    "Use letters, numbers, spaces, hyphens, or underscores.",
  );

export const addUserModelFromGenerationSchema = z.object({
  modelGenerationId: z.string().uuid(),
  name: userModelNameSchema,
});

export type AddUserModelFromGenerationInput = z.infer<
  typeof addUserModelFromGenerationSchema
>;

export function slugifyModelName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

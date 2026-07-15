"use server";

import { runAction } from "@/lib/actions/run-action";
import {
  addUserModelFromGenerationSchema,
  type AddUserModelFromGenerationInput,
} from "@/schemas/user-models/user-model.schema";
import { addUserModelFromGeneration } from "@/services/user-models";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { UserModel } from "@/types/user-model";

export async function addUserModelFromGenerationAction(
  input: AddUserModelFromGenerationInput,
): Promise<ActionResult<UserModel>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = addUserModelFromGenerationSchema.parse(input);

    return addUserModelFromGeneration(user.id, parsed);
  }, "addUserModelFromGenerationAction");
}

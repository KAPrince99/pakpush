"use server";

import { runAction } from "@/lib/actions/run-action";
import { listUserModelsForUser } from "@/services/user-models";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { UserModel } from "@/types/user-model";

export async function listUserModelsAction(): Promise<
  ActionResult<UserModel[]>
> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    return listUserModelsForUser(user.id);
  }, "listUserModelsAction");
}

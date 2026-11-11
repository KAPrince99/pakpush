"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { deleteCatalogItemInputSchema } from "@/schemas/catalog/catalog-item.schema";
import { deleteCatalogItem } from "@/services/catalog";
import { syncCurrentUser } from "@/services/users/user.service";

export async function deleteCatalogItemAction(input: {
  id: string;
}): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = deleteCatalogItemInputSchema.parse(input);
    await deleteCatalogItem(user.id, parsed.id);
    return { id: parsed.id };
  }, "deleteCatalogItemAction");
}

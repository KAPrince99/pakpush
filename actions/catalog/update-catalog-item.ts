"use server";

import type { CatalogItem } from "@/features/catalog/types";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { updateCatalogItemInputSchema } from "@/schemas/catalog/catalog-item.schema";
import { updateCatalogItem } from "@/services/catalog";
import { syncCurrentUser } from "@/services/users/user.service";

export async function updateCatalogItemAction(input: {
  id: string;
  name: string;
  type: string;
  file?: File;
}): Promise<ActionResult<CatalogItem>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = updateCatalogItemInputSchema.parse(input);
    return updateCatalogItem(user.id, parsed);
  }, "updateCatalogItemAction");
}

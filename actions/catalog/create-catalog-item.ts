"use server";

import type { CatalogItem } from "@/features/catalog/types";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { createCatalogItemInputSchema } from "@/schemas/catalog/catalog-item.schema";
import { createCatalogItem } from "@/services/catalog";
import { syncCurrentUser } from "@/services/users/user.service";

export async function createCatalogItemAction(input: {
  name: string;
  type: string;
  file: File;
}): Promise<ActionResult<CatalogItem>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createCatalogItemInputSchema.parse(input);
    return createCatalogItem(user.id, parsed);
  }, "createCatalogItemAction");
}

"use server";

import type { CatalogItem } from "@/features/catalog/types";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { listCatalogItemsForUser } from "@/services/catalog";
import { syncCurrentUser } from "@/services/users/user.service";

export async function listCatalogItemsAction(): Promise<
  ActionResult<CatalogItem[]>
> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    return listCatalogItemsForUser(user.id);
  }, "listCatalogItemsAction");
}

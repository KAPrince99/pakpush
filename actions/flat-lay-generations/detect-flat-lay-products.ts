"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { detectFlatLayProductsActionInputSchema } from "@/schemas/flat-lay/product-detection.schema";
import type { FlatLayMultiProductDetection } from "@/schemas/flat-lay/product-detection.schema";
import { detectFlatLayProductsForUser } from "@/services/flat-lay-generations/detect-flat-lay-products.service";
import { syncCurrentUser } from "@/services/users/user.service";

export async function detectFlatLayProductsAction(
  input: unknown,
): Promise<ActionResult<FlatLayMultiProductDetection>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = detectFlatLayProductsActionInputSchema.parse(input);
    return detectFlatLayProductsForUser(user.id, parsed);
  }, "detectFlatLayProductsAction");
}

"use server";

import { flatLayBatchIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import { listFlatLayGenerationsByBatchId } from "@/services/flat-lay-generations";
import { toFlatLayGenerationView } from "@/services/flat-lay-generations/flat-lay-generation-view";
import { syncCurrentUser } from "@/services/users/user.service";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export async function listFlatLayGenerationsByBatchQuery(
  batchId: string,
): Promise<FlatLayGenerationView[]> {
  const user = await syncCurrentUser();
  const parsedBatchId = flatLayBatchIdSchema.parse(batchId);
  const generations = await listFlatLayGenerationsByBatchId(
    user.id,
    parsedBatchId,
  );
  return generations.map(toFlatLayGenerationView);
}

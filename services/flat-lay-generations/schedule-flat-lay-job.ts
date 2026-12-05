import "server-only";

import { after } from "next/server";
import { getGenerationMode } from "@/lib/generations/mode";
import { processDummyFlatLayGeneration } from "@/services/flat-lay-generations/dummy-flat-lay-generation.service";
import { processLiveFlatLayGeneration } from "@/services/flat-lay-generations/live-flat-lay-generation.service";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

export function scheduleFlatLayJob(
  generationId: string,
): Promise<FlatLayGeneration> | null {
  if (getGenerationMode() === "dummy") {
    return processDummyFlatLayGeneration(generationId);
  }

  after(() => processLiveFlatLayGeneration(generationId));
  return null;
}

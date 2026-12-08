import "server-only";

import { after } from "next/server";
import { getGenerationMode } from "@/lib/generations/mode";
import { processDummyVirtualTryOnGeneration } from "@/services/virtual-try-on-generations/dummy-virtual-try-on-generation.service";
import { processLiveVirtualTryOnGeneration } from "@/services/virtual-try-on-generations/live-virtual-try-on-generation.service";
import type { VirtualTryOnGeneration } from "@/types/virtual-try-on-generation";

export function scheduleVirtualTryOnJob(
  generationId: string,
): Promise<VirtualTryOnGeneration> | null {
  if (getGenerationMode() === "dummy") {
    return processDummyVirtualTryOnGeneration(generationId);
  }

  after(() => processLiveVirtualTryOnGeneration(generationId));
  return null;
}

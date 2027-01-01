import { isGenerationActive } from "@/features/generations/utils";
import type { GenerationStatus } from "@/types/generation";

export function isGenerationSettled(
  status: GenerationStatus | null | undefined,
) {
  return status === "completed" || status === "failed";
}

/**
 * Refresh once per finished look. Seeing the look making again, as on retry,
 * lets the next finish refresh Library and credits.
 */
export function shouldRefreshSettledGeneration(
  generationId: string | null | undefined,
  status: GenerationStatus | null | undefined,
  settledIds: Set<string>,
) {
  if (!generationId || !status) {
    return false;
  }

  if (isGenerationActive(status)) {
    settledIds.delete(generationId);
    return false;
  }

  if (!isGenerationSettled(status) || settledIds.has(generationId)) {
    return false;
  }

  settledIds.add(generationId);
  return true;
}

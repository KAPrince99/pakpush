import type { FlatLayGeneration } from "@/types/flat-lay-generation";

export type FlatLayLibraryRow = {
  generation: FlatLayGeneration;
  /** Number of sibling jobs for Separate batches; 1 for single/combined. */
  batchSize: number;
};

/**
 * Collapse Separate siblings that share `batch_id` into one library row.
 * Single / combined (`batch_id` null) stay 1:1.
 * Representative: earliest sibling for stable id; latest completed output for thumb.
 */
export function groupFlatLayGenerationsForLibrary(
  rows: FlatLayGeneration[],
): FlatLayLibraryRow[] {
  const withoutBatch: FlatLayLibraryRow[] = [];
  const byBatch = new Map<string, FlatLayGeneration[]>();

  for (const row of rows) {
    if (!row.batch_id) {
      withoutBatch.push({ generation: row, batchSize: 1 });
      continue;
    }

    const group = byBatch.get(row.batch_id) ?? [];
    group.push(row);
    byBatch.set(row.batch_id, group);
  }

  const representatives: FlatLayLibraryRow[] = [];

  for (const group of byBatch.values()) {
    const sorted = [...group].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
    const earliest = sorted[0]!;
    const latestWithOutput =
      [...sorted].reverse().find((row) => Boolean(row.output_url)) ?? earliest;

    representatives.push({
      generation: {
        ...earliest,
        output_url: latestWithOutput.output_url,
      },
      batchSize: sorted.length,
    });
  }

  return [...withoutBatch, ...representatives].sort(
    (a, b) =>
      new Date(b.generation.created_at).getTime() -
      new Date(a.generation.created_at).getTime(),
  );
}

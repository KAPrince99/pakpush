import "server-only";

import { AppError } from "@/lib/errors";
import {
  toLibraryFlatLayItem,
  toLibraryImageReferenceItem,
  toLibraryOnModelItem,
  toLibraryVirtualTryOnItem,
} from "@/services/library/library-item-view";
import { listCompletedFlatLayGenerationsForProjectIds } from "@/services/flat-lay-generations";
import { listCompletedImageReferenceGenerationsForProjectIds } from "@/services/image-reference-generations";
import { listCompletedOnModelGenerationsForProjectIds } from "@/services/on-model-generations";
import { listCompletedVirtualTryOnGenerationsForProjectIds } from "@/services/virtual-try-on-generations";
import type { LibraryItem, LibraryItemKind } from "@/features/library/types";

const PROJECT_LIBRARY_KINDS = [
  "flat-lay",
  "on-model",
  "image-reference",
  "try-on",
] as const;

type ProjectLibraryKind = (typeof PROJECT_LIBRARY_KINDS)[number];

function isProjectLibraryKind(kind: LibraryItemKind): kind is ProjectLibraryKind {
  return (PROJECT_LIBRARY_KINDS as readonly string[]).includes(kind);
}

/** Completed generations for one project, newest first. */
export async function listLibraryProjectGenerationsForUser(
  userId: string,
  kind: LibraryItemKind,
  projectId: string,
): Promise<LibraryItem[]> {
  if (!isProjectLibraryKind(kind)) {
    throw AppError.validation("This tool does not support project galleries.");
  }

  if (kind === "flat-lay") {
    const rows = await listCompletedFlatLayGenerationsForProjectIds(userId, [
      projectId,
    ]);
    return rows
      .map((row) => toLibraryFlatLayItem(row, 1))
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }

  if (kind === "on-model") {
    const rows = await listCompletedOnModelGenerationsForProjectIds(userId, [
      projectId,
    ]);
    return rows
      .map((row) => toLibraryOnModelItem(row))
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }

  if (kind === "try-on") {
    const rows = await listCompletedVirtualTryOnGenerationsForProjectIds(
      userId,
      [projectId],
    );
    return rows
      .map((row) => toLibraryVirtualTryOnItem(row))
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }

  const rows = await listCompletedImageReferenceGenerationsForProjectIds(
    userId,
    [projectId],
  );
  return rows
    .map((row) => toLibraryImageReferenceItem(row))
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

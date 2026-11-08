"use server";

import { AppError, logServerError } from "@/lib/errors";
import {
  libraryItemKindSchema,
} from "@/schemas/library/library-item.schema";
import { listLibraryProjectGenerationsForUser } from "@/services/library/list-library-project-generations.service";
import { requireCurrentUser } from "@/services/users/user.service";
import type { LibraryItem } from "@/features/library/types";
import { z } from "zod";

const projectIdSchema = z.string().uuid();

export async function listLibraryProjectGenerationsQuery(
  kind: string,
  projectId: string,
): Promise<LibraryItem[]> {
  try {
    const user = await requireCurrentUser();
    const parsedKind = libraryItemKindSchema.parse(kind);
    const parsedProjectId = projectIdSchema.parse(projectId);
    return await listLibraryProjectGenerationsForUser(
      user.id,
      parsedKind,
      parsedProjectId,
    );
  } catch (error) {
    logServerError(error, "listLibraryProjectGenerationsQuery");

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError("Unable to load project generations.");
  }
}

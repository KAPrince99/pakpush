"use server";

import { AppError, logServerError } from "@/lib/errors";
import {
  libraryItemIdSchema,
  libraryItemKindSchema,
} from "@/schemas/library/library-item.schema";
import { getLibraryItemForUser } from "@/services/library/get-library-item.service";
import { requireCurrentUser } from "@/services/users/user.service";
import type { LibraryItem } from "@/features/library/types";

export async function getLibraryItemQuery(
  kind: string,
  id: string,
): Promise<LibraryItem> {
  try {
    const user = await requireCurrentUser();
    const parsedKind = libraryItemKindSchema.parse(kind);
    const parsedId = libraryItemIdSchema.parse(id);
    return await getLibraryItemForUser(user.id, parsedKind, parsedId);
  } catch (error) {
    logServerError(error, "getLibraryItemQuery");

    if (error instanceof AppError) {
      throw error;
    }

    throw AppError.notFound("This generation could not be found.");
  }
}

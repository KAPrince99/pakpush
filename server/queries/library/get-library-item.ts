"use server";

import { modelGenerationIdSchema } from "@/schemas/model-generation/model-generation.schema";
import { getModelGenerationById } from "@/services/model-generations";
import { getGenerationById } from "@/services/generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { LibraryItem } from "@/features/library/types";

export async function getLibraryItemQuery(
  kind: "try-on" | "model",
  id: string,
): Promise<LibraryItem> {
  const user = await syncCurrentUser();
  const parsedId = modelGenerationIdSchema.parse(id);

  if (kind === "model") {
    const generation = await getModelGenerationById(parsedId, user.id);

    if (!generation?.output_url) {
      throw new Error("Model generation not found.");
    }

    return {
      kind: "model",
      id: generation.id,
      created_at: generation.created_at,
      output_url: generation.output_url,
      source_image_url: generation.source_image_url,
      generation,
    };
  }

  const generation = await getGenerationById(parsedId, user.id);

  if (!generation?.output_url) {
    throw new Error("Generation not found.");
  }

  return {
    kind: "try-on",
    id: generation.id,
    created_at: generation.created_at,
    output_url: generation.output_url,
    generation,
  };
}

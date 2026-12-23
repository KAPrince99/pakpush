import "server-only";

import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { getModelById } from "@/features/models/catalog";
import type { Actor } from "@/services/actors";

export type OnModelPresetModel = {
  id: (typeof IMAGE_REFERENCE_MODEL_IDS)[number];
  name: string;
  imageUrl: string;
};

export function listOnModelModelsForActor(
  _actor: Actor,
): OnModelPresetModel[] {
  return IMAGE_REFERENCE_MODEL_IDS.map((id) => {
    const model = getModelById(id);
    if (!model) {
      throw new Error(`On-Model preset ${id} is missing from the model catalog.`);
    }

    return {
      id,
      name: model.name,
      imageUrl: model.imageUrl,
    };
  });
}

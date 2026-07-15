import type { Model } from "@/features/models/types";
import type { UserModel } from "@/types/user-model";

/** Shared client/server mapper — keep free of server-only imports. */
export function toCatalogModel(userModel: UserModel): Model {
  return {
    id: userModel.id,
    name: userModel.name,
    imageUrl: userModel.image_url,
  };
}

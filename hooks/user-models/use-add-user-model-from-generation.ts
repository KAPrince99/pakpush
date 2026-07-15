"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addUserModelFromGenerationAction } from "@/actions/user-models/add-user-model-from-generation";
import { setUserModelCatalog } from "@/features/models/catalog";
import { toCatalogModel } from "@/features/models/to-catalog-model";
import { userModelKeys } from "@/lib/query/keys";
import type { AddUserModelFromGenerationInput } from "@/schemas/user-models/user-model.schema";
import type { UserModel } from "@/types/user-model";

export function useAddUserModelFromGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AddUserModelFromGenerationInput) => {
      const result = await addUserModelFromGenerationAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (userModel) => {
      queryClient.setQueryData<UserModel[]>(userModelKeys.list(), (current) => {
        const existing = current ?? [];
        if (existing.some((model) => model.id === userModel.id)) {
          return existing;
        }
        return [userModel, ...existing];
      });

      const cached =
        queryClient.getQueryData<UserModel[]>(userModelKeys.list()) ?? [
          userModel,
        ];
      setUserModelCatalog(cached.map(toCatalogModel));
    },
  });
}

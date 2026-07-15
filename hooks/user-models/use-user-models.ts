"use client";

import { useQuery } from "@tanstack/react-query";
import { listUserModelsAction } from "@/actions/user-models/list-user-models";
import { userModelKeys } from "@/lib/query/keys";

export function useUserModels() {
  return useQuery({
    queryKey: userModelKeys.list(),
    queryFn: async () => {
      const result = await listUserModelsAction();

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}

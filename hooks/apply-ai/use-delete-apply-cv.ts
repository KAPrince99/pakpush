"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteApplyCvAction } from "@/actions/apply-ai/delete-apply-cv";
import { applyAiKeys } from "@/lib/query/keys";
import type { ApplyCvListItem } from "@/types/apply-ai";

export function useDeleteApplyCv() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteApplyCvAction(id);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: applyAiKeys.cv(id) });
      queryClient.setQueryData<ApplyCvListItem[]>(applyAiKeys.cvs(), (current) =>
        current?.filter((item) => item.id !== id),
      );
      queryClient.invalidateQueries({ queryKey: applyAiKeys.cvs() });
    },
  });
}

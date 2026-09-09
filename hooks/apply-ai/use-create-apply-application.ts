"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createApplyApplicationAction } from "@/actions/apply-ai/create-application";
import { applyAiKeys } from "@/lib/query/keys";
import type { CreateApplyApplicationInput } from "@/schemas/apply-ai/job.schema";
import type { ApplyApplicationWorkspace } from "@/types/apply-ai";

export function useCreateApplyApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateApplyApplicationInput) => {
      const result = await createApplyApplicationAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (workspace) => {
      queryClient.setQueryData<ApplyApplicationWorkspace>(
        applyAiKeys.application(workspace.id),
        workspace,
      );
      queryClient.invalidateQueries({ queryKey: applyAiKeys.applications() });
    },
  });
}

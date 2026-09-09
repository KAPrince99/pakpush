"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { analyzeApplyApplicationAction } from "@/actions/apply-ai/analyze-application";
import { applyAiKeys } from "@/lib/query/keys";
import type { ApplyApplicationWorkspace } from "@/types/apply-ai";

export function useAnalyzeApplyApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (applicationId: string) => {
      const result = await analyzeApplyApplicationAction(applicationId);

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

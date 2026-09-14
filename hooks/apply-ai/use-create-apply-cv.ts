"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createApplyCvAction } from "@/actions/apply-ai/create-apply-cv";
import { applyAiKeys } from "@/lib/query/keys";
import type { ApplyJobFormValues } from "@/schemas/apply-ai/job.schema";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";

export function useCreateApplyCv() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ApplyJobFormValues): Promise<ApplyCvPdfResult> => {
      const result = await createApplyCvAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (file) => {
      queryClient.invalidateQueries({ queryKey: applyAiKeys.cvs() });

      if (file.id) {
        queryClient.invalidateQueries({ queryKey: applyAiKeys.cv(file.id) });
      }
    },
  });
}

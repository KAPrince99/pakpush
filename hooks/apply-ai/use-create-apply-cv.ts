"use client";

import { useMutation } from "@tanstack/react-query";
import { createApplyCvAction } from "@/actions/apply-ai/create-apply-cv";
import type { ApplyJobFormValues } from "@/schemas/apply-ai/job.schema";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";

export function useCreateApplyCv() {
  return useMutation({
    mutationFn: async (input: ApplyJobFormValues): Promise<ApplyCvPdfResult> => {
      const result = await createApplyCvAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}

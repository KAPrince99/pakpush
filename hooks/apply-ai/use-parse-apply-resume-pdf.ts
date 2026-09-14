"use client";

import { useMutation } from "@tanstack/react-query";
import { parseApplyResumePdfAction } from "@/actions/apply-ai/parse-apply-resume-pdf";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export function useParseApplyResumePdf() {
  return useMutation({
    mutationFn: async (file: File): Promise<ApplyResumeFormValues> => {
      const result = await parseApplyResumePdfAction(file);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { downloadApplyProfilePdfAction } from "@/actions/apply-ai/download-apply-profile-pdf";
import { applyAiKeys } from "@/lib/query/keys";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";
import type { ApplyProfileQueryResult } from "@/types/apply-ai";

export function useDownloadApplyProfilePdf() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ApplyResumeFormValues) => {
      const result = await downloadApplyProfilePdfAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ resume }) => {
      queryClient.setQueryData<ApplyProfileQueryResult>(
        applyAiKeys.profile(),
        (current) => ({
          resume,
          defaults: current?.defaults ?? {
            fullName: resume.fullName,
            email: resume.email,
          },
        }),
      );
      void queryClient.invalidateQueries({ queryKey: applyAiKeys.profile() });
    },
  });
}

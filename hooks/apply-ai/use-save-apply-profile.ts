"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { saveApplyProfileAction } from "@/actions/apply-ai/save-apply-profile";
import { applyAiKeys } from "@/lib/query/keys";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";
import type { ApplyProfileQueryResult } from "@/types/apply-ai";

export function useSaveApplyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ApplyProfileFormValues) => {
      const result = await saveApplyProfileAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (profile) => {
      queryClient.setQueryData<ApplyProfileQueryResult>(
        applyAiKeys.profile(),
        (current) => ({
          profile,
          defaults: current?.defaults ?? {
            fullName: profile.full_name,
            email: profile.email ?? "",
          },
        }),
      );
    },
  });
}

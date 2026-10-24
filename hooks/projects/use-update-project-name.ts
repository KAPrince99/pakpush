"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateProjectNameAction } from "@/actions/projects/update-project-name";
import { libraryKeys } from "@/lib/query/keys";
import type { UpdateProjectNameInput } from "@/schemas/projects/project.schema";

export function useUpdateProjectName() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateProjectNameInput) => {
      const result = await updateProjectNameAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
    },
  });
}

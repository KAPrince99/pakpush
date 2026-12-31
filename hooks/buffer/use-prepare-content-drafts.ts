"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deletePrepareContentDraftAction } from "@/actions/buffer/delete-prepare-content-draft";
import { listPrepareContentDraftsAction } from "@/actions/buffer/list-prepare-content-drafts";
import { savePrepareContentDraftAction } from "@/actions/buffer/save-prepare-content-draft";
import { AppError } from "@/lib/errors";
import { bufferKeys } from "@/lib/query/keys";
import type {
  PrepareContentDraft,
  SavePrepareContentDraftInput,
} from "@/schemas/buffer/prepare-content-draft.schema";

export function usePrepareContentDrafts(enabled = true) {
  return useQuery({
    queryKey: bufferKeys.prepareContentDrafts(),
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async () => {
      const result = await listPrepareContentDraftsAction();
      if (!result.success) {
        throw new AppError(result.error.message);
      }
      return result.data;
    },
  });
}

export function useSavePrepareContentDraft() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SavePrepareContentDraftInput) => {
      const result = await savePrepareContentDraftAction(input);
      if (!result.success) {
        throw new AppError(result.error.message);
      }
      return result.data;
    },
    onSuccess: (draft) => {
      queryClient.setQueryData(bufferKeys.prepareContentDraft(draft.id), draft);
      queryClient.setQueryData<PrepareContentDraft[]>(
        bufferKeys.prepareContentDrafts(),
        (current) => [draft, ...(current ?? []).filter((item) => item.id !== draft.id)],
      );
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.prepareContentDrafts(),
      });
    },
  });
}

export function useDeletePrepareContentDraft() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (draftId: string) => {
      const result = await deletePrepareContentDraftAction(draftId);
      if (!result.success) {
        throw new AppError(result.error.message);
      }
      return result.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData<PrepareContentDraft[]>(
        bufferKeys.prepareContentDrafts(),
        (current) => (current ?? []).filter((item) => item.id !== data.id),
      );
      queryClient.removeQueries({
        queryKey: bufferKeys.prepareContentDraft(data.id),
      });
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.prepareContentDrafts(),
      });
    },
  });
}

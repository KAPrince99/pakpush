"use client";

import { useCallback, useState } from "react";
import { arrivalClass } from "@/features/apps/arrival";
import { BufferPostDraftsList } from "@/features/buffer/components/buffer-post-drafts-list";
import { BufferPostSheet } from "@/features/buffer/components/buffer-post-sheet";
import { imageUrlsFromPrepareContentDraft } from "@/features/drafts/lib/draft-image-urls";
import {
  useDeletePrepareContentDraft,
  usePrepareContentDrafts,
} from "@/hooks/buffer/use-prepare-content-drafts";
import { AppError, toSafeError } from "@/lib/errors";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

export function DraftsView() {
  const draftsQuery = usePrepareContentDrafts(true);
  const deleteMutation = useDeletePrepareContentDraft();
  const [openDraft, setOpenDraft] = useState<PrepareContentDraft | null>(null);
  const [deletingDraftId, setDeletingDraftId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const drafts = draftsQuery.data ?? [];
  const pending =
    !draftsQuery.isError &&
    (draftsQuery.isPending ||
      draftsQuery.data === undefined ||
      (draftsQuery.isFetching && drafts.length === 0));

  const handleDelete = useCallback(
    async (draftId: string) => {
      setDeletingDraftId(draftId);
      setDeleteError(null);
      try {
        await deleteMutation.mutateAsync(draftId);
        setOpenDraft((current) => (current?.id === draftId ? null : current));
      } catch (error) {
        setDeleteError(
          error instanceof AppError
            ? toSafeError(error).message
            : "Unable to delete that draft.",
        );
      } finally {
        setDeletingDraftId(null);
      }
    },
    [deleteMutation],
  );

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white">
      <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <div className={arrivalClass(1)}>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Drafts
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Saved posts you can keep preparing. Publishing still happens in the
            Buffer sheet.
          </p>
        </div>

        <div className={`mt-8 ${arrivalClass(2)}`}>
          {deleteError ? (
            <p className="mb-4 text-sm text-red-600">{deleteError}</p>
          ) : null}
          <BufferPostDraftsList
            drafts={drafts}
            pending={pending}
            failed={draftsQuery.isError}
            intro="Open a draft to keep preparing."
            onOpen={setOpenDraft}
            onDelete={(draftId) => {
              void handleDelete(draftId);
            }}
            deletingId={deletingDraftId}
          />
        </div>
      </div>

      {openDraft ? (
        <BufferPostSheet
          key={openDraft.id}
          imageUrls={imageUrlsFromPrepareContentDraft(openDraft)}
          initialDraft={openDraft}
          onClose={() => setOpenDraft(null)}
        />
      ) : null}
    </div>
  );
}

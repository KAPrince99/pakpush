"use client";

import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import { BufferPendingSpinner } from "@/features/buffer/components/buffer-pending-spinner";
import { prepareContentDraftPreview } from "@/features/buffer/lib/prepare-content-draft-preview";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

type BufferPostDraftsListProps = {
  drafts: PrepareContentDraft[];
  pending: boolean;
  failed: boolean;
  onBack?: () => void;
  onOpen: (draft: PrepareContentDraft) => void;
  onDelete: (draftId: string) => void;
  deletingId: string | null;
  intro?: string;
};

function formatUpdatedAt(value: string) {
  const time = Date.parse(value);
  if (Number.isNaN(time)) {
    return "";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(time);
}

function DraftRowSkeleton() {
  return (
    <li
      className="flex items-stretch gap-3 border border-border bg-hover/40 p-3"
      aria-hidden="true"
    >
      <div className="h-16 w-16 shrink-0 animate-pulse border border-border bg-hover" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <div className="h-4 w-[75%] max-w-[16rem] animate-pulse rounded bg-hover" />
        <div className="h-3 w-[45%] max-w-[10rem] animate-pulse rounded bg-hover" />
      </div>
      <div className="h-8 w-16 shrink-0 animate-pulse rounded-md border border-border bg-hover" />
    </li>
  );
}

function DraftsListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul
      className="min-h-0 flex-1 space-y-2 overflow-y-auto"
      aria-busy="true"
      aria-label="Loading drafts"
    >
      {Array.from({ length: count }, (_, index) => (
        <DraftRowSkeleton key={index} />
      ))}
    </ul>
  );
}

export function BufferPostDraftsList({
  drafts,
  pending,
  failed,
  onBack,
  onOpen,
  onDelete,
  deletingId,
  intro = "Open a draft to keep preparing, from any studio.",
}: BufferPostDraftsListProps) {
  const listBusy = deletingId !== null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          {onBack ? (
            <h3 className="text-base font-semibold text-foreground">Drafts</h3>
          ) : null}
          <p className="text-sm text-muted">{intro}</p>
        </div>
        {onBack ? (
          <Button
            type="button"
            variant="secondary"
            disabled={listBusy}
            className="border-border bg-hover text-foreground hover:bg-hover"
            onClick={onBack}
          >
            Back
          </Button>
        ) : null}
      </div>

      {failed ? (
        <p className="text-sm text-red-600">Could not load drafts.</p>
      ) : null}

      {pending ? <DraftsListSkeleton /> : null}

      {!pending && !failed && drafts.length === 0 ? (
        <p className="text-sm text-muted">No saved drafts yet.</p>
      ) : null}

      {!pending && !failed && drafts.length > 0 ? (
        <ul
          className="min-h-0 flex-1 space-y-2 overflow-y-auto"
          aria-busy={listBusy}
        >
          {drafts.map((draft) => {
            const preview = prepareContentDraftPreview(draft);
            const deleting = deletingId === draft.id;

            return (
              <li
                key={draft.id}
                className="flex items-stretch gap-3 border border-border bg-hover/40 p-3"
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={listBusy}
                  onClick={() => onOpen(draft)}
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden border border-border bg-background">
                    {preview.imageUrl ? (
                      <AppImage
                        src={preview.imageUrl}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm text-foreground">
                      {preview.caption || "Untitled draft"}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {preview.channelCount === 0
                        ? "No channels selected"
                        : preview.channelCount === 1
                          ? "1 channel"
                          : `${preview.channelCount} channels`}
                      {draft.updatedAt
                        ? ` · ${formatUpdatedAt(draft.updatedAt)}`
                        : ""}
                    </p>
                  </div>
                </button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={listBusy}
                  aria-busy={deleting}
                  className="border-border bg-hover text-foreground hover:bg-hover"
                  onClick={() => onDelete(draft.id)}
                >
                  <span className="inline-flex items-center gap-2" aria-live="polite">
                    {deleting ? <BufferPendingSpinner tone="onSurface" /> : null}
                    Delete
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

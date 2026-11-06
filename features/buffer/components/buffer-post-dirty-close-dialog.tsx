"use client";

import { Button } from "@/components/ui/button";
import { BufferPendingSpinner } from "@/features/buffer/components/buffer-pending-spinner";

type BufferPostDirtyCloseDialogProps = {
  saving: boolean;
  onCancel: () => void;
  onDiscard: () => void;
  onSave: () => void;
  canSave: boolean;
};

export function BufferPostDirtyCloseDialog({
  saving,
  onCancel,
  onDiscard,
  onSave,
  canSave,
}: BufferPostDirtyCloseDialogProps) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="presentation"
      onClick={saving ? undefined : onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-dirty-close-title"
        aria-busy={saving}
        className="w-full max-w-sm border border-border bg-background p-6 shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="buffer-dirty-close-title"
          className="text-base font-semibold text-foreground"
        >
          Save this draft?
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          You have prepared content that has not been saved. Save it as a draft,
          discard it, or keep editing.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" variant="secondary" onClick={onDiscard} disabled={saving}>
            Discard
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onSave}
            disabled={saving || !canSave}
            aria-busy={saving}
            className="border-border bg-hover text-foreground hover:bg-hover"
          >
            <span className="inline-flex items-center gap-2" aria-live="polite">
              {saving ? <BufferPendingSpinner tone="onSurface" /> : null}
              Save draft
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}

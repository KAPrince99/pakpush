import { Button } from "@/components/ui/button";

type LibraryDeleteDialogProps = {
  count: number;
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export function LibraryDeleteDialog({
  count,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: LibraryDeleteDialogProps) {
  const isPlural = count !== 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isPlural ? "Delete generations" : "Delete generation"}
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border bg-elevated p-6 shadow-xl"
      >
        <h2 className="text-base font-semibold text-foreground">
          {isPlural
            ? `Delete ${count} generations?`
            : "Delete this generation?"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          This permanently removes{" "}
          {isPlural ? "the selected generations" : "the generation"} and{" "}
          {isPlural ? "their" : "its"} stored images. This can&apos;t be undone.
        </p>
        {error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isDeleting}
            className="bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
          >
            <span className="inline-flex items-center gap-2" aria-live="polite">
              {isDeleting ? (
                <span
                  aria-hidden="true"
                  className="size-4 shrink-0 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              ) : null}
              Delete
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}

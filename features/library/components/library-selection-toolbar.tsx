import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";

type LibrarySelectionToolbarProps = {
  selectedCount: number;
  allVisibleSelected: boolean;
  isSelectingAll?: boolean;
  isDownloading?: boolean;
  downloadError?: string | null;
  onToggleSelectAll: () => void;
  onClear: () => void;
  onDownload: () => void;
  onDelete: () => void;
};

export function LibrarySelectionToolbar({
  selectedCount,
  allVisibleSelected,
  isSelectingAll = false,
  isDownloading = false,
  downloadError = null,
  onToggleSelectAll,
  onClear,
  onDownload,
  onDelete,
}: LibrarySelectionToolbarProps) {
  if (selectedCount === 0) {
    return null;
  }

  const selectLabel = isSelectingAll
    ? "Selecting…"
    : allVisibleSelected
      ? "Deselect all"
      : "Select all";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={onToggleSelectAll}
          disabled={isSelectingAll || isDownloading}
        >
          <span className="inline-flex items-center gap-2">
            {isSelectingAll ? <PakpushSpinner tone="onSurface" /> : null}
            {selectLabel}
          </span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={onDownload}
          disabled={isSelectingAll || isDownloading}
        >
          <span className="inline-flex items-center gap-2">
            {isDownloading ? <PakpushSpinner tone="onSurface" /> : null}
            {isDownloading ? "Downloading…" : "Download"}
          </span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={onClear}
          disabled={isSelectingAll || isDownloading}
        >
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={onDelete}
          disabled={isSelectingAll || isDownloading}
          className="bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
        >
          Delete
        </Button>
      </div>
      {downloadError ? (
        <p className="text-xs text-red-600 dark:text-red-400">{downloadError}</p>
      ) : null}
    </div>
  );
}

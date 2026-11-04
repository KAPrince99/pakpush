import { Button } from "@/components/ui/button";

type LibrarySelectionToolbarProps = {
  selectedCount: number;
  allVisibleSelected: boolean;
  onToggleSelectAll: () => void;
  onClear: () => void;
  onDelete: () => void;
};

export function LibrarySelectionToolbar({
  selectedCount,
  allVisibleSelected,
  onToggleSelectAll,
  onClear,
  onDelete,
}: LibrarySelectionToolbarProps) {
  if (selectedCount === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" size="sm" onClick={onToggleSelectAll}>
        {allVisibleSelected ? "Deselect all" : "Select all"}
      </Button>
      <Button variant="secondary" size="sm" onClick={onClear}>
        Cancel
      </Button>
      <Button
        size="sm"
        onClick={onDelete}
        className="bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
      >
        Delete
      </Button>
    </div>
  );
}

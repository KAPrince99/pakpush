"use client";

import { Button } from "@/components/ui/button";

export function MediaPostsSelectionToolbar({
  selectedCount,
  allVisibleSelected,
  disabled,
  onToggleSelectAll,
  onClear,
  onDelete,
}: {
  selectedCount: number;
  allVisibleSelected: boolean;
  disabled?: boolean;
  onToggleSelectAll: () => void;
  onClear: () => void;
  onDelete: () => void;
}) {
  if (selectedCount === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <p className="mr-auto text-sm text-muted sm:mr-0">
        {selectedCount} selected
      </p>
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled}
        onClick={onToggleSelectAll}
      >
        {allVisibleSelected ? "Deselect all" : "Select all"}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled}
        onClick={onClear}
      >
        Cancel
      </Button>
      <Button
        size="sm"
        disabled={disabled}
        className="bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
        onClick={onDelete}
      >
        Delete
      </Button>
    </div>
  );
}

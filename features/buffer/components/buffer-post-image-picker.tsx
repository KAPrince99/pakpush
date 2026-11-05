"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { StudioOutputPicker } from "@/features/studio/components/studio-output-picker";
import type { StudioPublishImage } from "@/lib/buffer/studio-publish-images";

type BufferPostImagePickerProps = {
  empty?: boolean;
  remainingSlots: number;
  onCancel: () => void;
  onConfirm: (imageUrls: string[]) => void;
};

export function BufferPostImagePicker({
  empty = false,
  remainingSlots,
  onCancel,
  onConfirm,
}: BufferPostImagePickerProps) {
  const [selected, setSelected] = useState<StudioPublishImage[]>([]);
  const selectedIds = useMemo(() => selected.map((item) => item.id), [selected]);
  const atLimit = selected.length >= remainingSlots;

  function toggleImage(image: StudioPublishImage) {
    setSelected((current) => {
      const exists = current.some((item) => item.id === image.id);

      if (exists) {
        return current.filter((item) => item.id !== image.id);
      }

      if (current.length >= remainingSlots) {
        return current;
      }

      return [...current, image];
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-sm font-medium text-foreground">
            {empty ? "Choose images" : "Add images"}
          </h3>
          <p className="text-xs text-muted">
            Select one or more Studio outputs, then add them to the post.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>

      <StudioOutputPicker
        selectionMode="multiple"
        selectedIds={selectedIds}
        onToggle={toggleImage}
        emptyMessage="No publishable Studio images yet. Generate one first."
      />

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border pt-3">
        <p className="text-xs text-muted">
          {selected.length === 0
            ? `Select up to ${remainingSlots}`
            : atLimit
              ? `${selected.length} selected · post limit reached`
              : `${selected.length} selected`}
        </p>
        <Button
          type="button"
          size="sm"
          disabled={selected.length === 0}
          onClick={() => onConfirm(selected.map((item) => item.imageUrl))}
        >
          Add{selected.length > 0 ? ` ${selected.length}` : ""}
        </Button>
      </div>
    </div>
  );
}

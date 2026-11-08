"use client";

import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";

type BufferDuplicateImageDialogProps = {
  imageUrls: readonly string[];
  onCancel: () => void;
  onConfirm: () => void;
};

export function BufferDuplicateImageDialog({
  imageUrls,
  onCancel,
  onConfirm,
}: BufferDuplicateImageDialogProps) {
  const count = imageUrls.length;
  const isPlural = count !== 1;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="presentation"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="buffer-duplicate-image-title"
        className="w-full max-w-sm border border-border bg-background p-6 shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="buffer-duplicate-image-title"
          className="text-base font-semibold text-foreground"
        >
          {isPlural ? "Images already exist" : "Image already exists"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {isPlural
            ? `${count} of these images are already in the post. Do you still want to add them?`
            : "This image is already in the post. Do you still want to add it?"}
        </p>
        {count > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {imageUrls.map((url) => (
              <div
                key={url}
                className="relative h-16 w-16 overflow-hidden border border-border bg-hover"
              >
                <AppImage
                  src={url}
                  alt="Image already in the post"
                  fill
                  sizes="64px"
                  className="object-contain p-1"
                />
              </div>
            ))}
          </div>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onCancel}>
            No
          </Button>
          <Button type="button" onClick={onConfirm}>
            Yes
          </Button>
        </div>
      </div>
    </div>
  );
}

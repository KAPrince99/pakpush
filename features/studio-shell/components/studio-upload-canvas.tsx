"use client";

import { memo, useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { imageUploadSchema } from "@/schemas/uploads/image-upload.schema";
import { cn } from "@/lib/utils";

type StudioUploadCanvasProps = {
  previewUrl: string | null;
  previewAlt: string;
  emptyTitle: string;
  emptyDescription: string;
  replaceLabel?: string;
  browseLabel?: string;
  onFile: (file: File) => void;
};

export const StudioUploadCanvas = memo(function StudioUploadCanvas({
  previewUrl,
  previewAlt,
  emptyTitle,
  emptyDescription,
  replaceLabel = "Replace photo",
  browseLabel = "Browse files",
  onFile,
}: StudioUploadCanvasProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File) => {
      const result = imageUploadSchema.safeParse(file);

      if (!result.success) {
        setError(result.error.issues[0]?.message ?? "Invalid image file.");
        return;
      }

      setError(null);
      onFile(file);
    },
    [onFile],
  );

  const onInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        handleFile(file);
      }
      event.target.value = "";
    },
    [handleFile],
  );

  const onDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);

      const file = event.dataTransfer.files?.[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile],
  );

  return (
    <div
      onDragEnter={() => setIsDragging(true)}
      onDragLeave={() => setIsDragging(false)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDrop}
      className="relative flex h-full min-h-0 w-full flex-1 flex-col"
    >
      <div className="relative min-h-0 w-full flex-1">
        {previewUrl ? (
          <>
            <StudioImage
              src={previewUrl}
              alt={previewAlt}
              className="absolute inset-0 h-full w-full object-contain"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2"
              onClick={() => inputRef.current?.click()}
            >
              {replaceLabel}
            </Button>
          </>
        ) : (
          <div
            className={cn(
              "flex h-full w-full items-center justify-center rounded-xl border border-dashed bg-surface px-6 text-center",
              isDragging ? "border-accent bg-hover" : "border-border",
            )}
          >
            <div>
              <p className="text-base font-medium text-foreground">
                {emptyTitle}
              </p>
              <p className="mt-1 text-xs text-muted">{emptyDescription}</p>
              <Button
                type="button"
                variant="secondary"
                className="mt-4"
                onClick={() => inputRef.current?.click()}
              >
                {browseLabel}
              </Button>
            </div>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/jfif,.jfif"
        className="hidden"
        onChange={onInputChange}
      />

      {error ? (
        <p className="absolute inset-x-0 bottom-4 text-center text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
});

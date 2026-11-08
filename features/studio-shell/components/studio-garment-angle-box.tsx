"use client";

import { memo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { parseStudioUpload } from "@/features/studio-shell/parse-upload";
import type { UploadedModel } from "@/features/models/types";
import { cn } from "@/lib/utils";

export const StudioGarmentAngleBox = memo(function StudioGarmentAngleBox({
  label,
  optional = false,
  photo,
  onFile,
  onClear,
}: {
  label: string;
  optional?: boolean;
  photo: UploadedModel | null;
  onFile: (file: UploadedModel) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File) {
    const parsed = parseStudioUpload(file);

    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    setError(null);
    onFile(parsed.value);
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      handleFile(file);
    }
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  }

  return (
    <div className="min-w-0 space-y-2">
      <p className="text-xs font-medium text-foreground">
        {label}
        {optional ? (
          <span className="font-normal text-muted"> · Optional</span>
        ) : null}
      </p>
      <div
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        className={cn(
          "flex min-h-36 flex-col rounded-xl border bg-white p-3 transition-colors",
          photo ? "border-border" : "border-dashed border-border",
          isDragging && "border-accent",
        )}
      >
        {photo ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <div className="relative h-24 w-full overflow-hidden rounded-lg bg-white">
              <StudioImage
                src={photo.previewUrl}
                alt={photo.fileName}
                sizes="240px"
                className="object-contain"
              />
            </div>
            <p className="truncate text-xs text-foreground">{photo.fileName}</p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <Button
              type="button"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              Upload
            </Button>
            <p className="mt-2 text-xs text-muted">
              {optional ? "Skip if you only have the front" : "JPG, PNG, or WebP"}
            </p>
          </div>
        )}
        {photo ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              Replace
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onClear}>
              Clear
            </Button>
          </div>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/jfif,.jfif"
          className="hidden"
          onChange={onInputChange}
        />
      </div>
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
});

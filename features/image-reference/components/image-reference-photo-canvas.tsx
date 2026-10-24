"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { cn } from "@/lib/utils";

export function ImageReferencePhotoCanvas() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reference = useImageReferenceStore((state) => state.reference);
  const setReference = useImageReferenceStore((state) => state.setReference);

  function handleFile(file: File) {
    const result = modelUploadSchema.safeParse(file);

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid image file.");
      return;
    }

    setError(null);
    setReference({
      file,
      previewUrl: URL.createObjectURL(file),
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "image/jpeg",
    });
  }

  function onInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      handleFile(file);
    }
    event.target.value = "";
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  }

  return (
    <div
      onDragEnter={() => setIsDragging(true)}
      onDragLeave={() => setIsDragging(false)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDrop}
      className="relative flex h-full min-h-0 w-full flex-1 flex-col"
    >
      <div className="relative min-h-0 w-full flex-1">
        {reference ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={reference.previewUrl}
              alt={reference.fileName}
              className="absolute inset-0 h-full w-full object-contain"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2"
              onClick={() => inputRef.current?.click()}
            >
              Replace photo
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
                Upload reference
              </p>
              <p className="mt-1 text-xs text-muted">
                JPG, PNG, WebP, AVIF, or JFIF up to 10MB. Scene, lights, and
                style stay locked.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-4"
                onClick={() => inputRef.current?.click()}
              >
                Browse files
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
}

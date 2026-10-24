"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { cn } from "@/lib/utils";

export function ImageReferenceModelUploadZone() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uploadedModel = useImageReferenceStore((state) => state.uploadedModel);
  const setUploadedModel = useImageReferenceStore(
    (state) => state.setUploadedModel,
  );

  function handleFile(file: File) {
    const result = modelUploadSchema.safeParse(file);

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid image file.");
      return;
    }

    setError(null);
    setUploadedModel({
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
    <div>
      <div
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        className={cn(
          "rounded-xl border border-dashed px-4 py-8 text-center transition-colors",
          isDragging ? "border-accent bg-hover" : "border-border bg-hover",
        )}
      >
        <p className="text-sm font-medium text-foreground">
          {uploadedModel
            ? "Drop a new photo to replace your model"
            : "Drag and drop a portrait photo"}
        </p>
        <p className="mt-1 text-xs text-muted">
          JPG, PNG, WebP, AVIF, or JFIF up to 10MB
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={() => inputRef.current?.click()}
        >
          {uploadedModel ? "Replace photo" : "Browse files"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/jfif,.jfif"
          className="hidden"
          onChange={onInputChange}
        />
      </div>
      {error ? (
        <p className="mt-3 text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}

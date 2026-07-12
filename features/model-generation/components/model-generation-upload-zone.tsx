"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useModelGenerationStore } from "@/features/model-generation/store/model-generation-store";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { cn } from "@/lib/utils";

type ModelGenerationUploadZoneProps = {
  className?: string;
  variant?: "dropzone" | "replace";
};

export function ModelGenerationUploadZone({
  className,
  variant = "dropzone",
}: ModelGenerationUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setSource = useModelGenerationStore((state) => state.setSource);

  function handleFile(file: File) {
    const result = modelUploadSchema.safeParse(file);

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid image file.");
      return;
    }

    setError(null);
    setSource({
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

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp,image/avif,image/jfif,.jfif"
      className="hidden"
      onChange={onInputChange}
    />
  );

  if (variant === "replace") {
    return (
      <div className={cn(className)}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => inputRef.current?.click()}
        >
          Replace photo
        </Button>
        {fileInput}
        {error ? (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <div
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        className={cn(
          "rounded-xl border border-dashed px-6 py-12 text-center transition-colors",
          isDragging
            ? "border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-900"
            : "border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/50",
        )}
      >
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Drag and drop a portrait photo
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          JPG, PNG, WebP, AVIF, or JFIF up to 10MB
        </p>
        <Button
          type="button"
          variant="secondary"
          className="mt-4"
          onClick={() => inputRef.current?.click()}
        >
          Browse files
        </Button>
        {fileInput}
      </div>

      {error ? (
        <p className="mt-3 text-center text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}

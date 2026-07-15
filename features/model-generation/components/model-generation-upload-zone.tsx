"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  MODEL_GENERATION_MAX_SOURCE_PHOTOS,
} from "@/features/model-generation/constants";
import {
  selectCanAddMoreSources,
  useModelGenerationStore,
} from "@/features/model-generation/store/model-generation-store";
import type { ModelGenerationSource } from "@/features/model-generation/types";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { cn } from "@/lib/utils";

type ModelGenerationUploadZoneProps = {
  className?: string;
  variant?: "dropzone" | "add";
};

function toSource(file: File): ModelGenerationSource {
  return {
    file,
    previewUrl: URL.createObjectURL(file),
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || "image/jpeg",
  };
}

export function ModelGenerationUploadZone({
  className,
  variant = "dropzone",
}: ModelGenerationUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addSources = useModelGenerationStore((state) => state.addSources);
  const canAddMore = useModelGenerationStore(selectCanAddMoreSources);
  const sourceCount = useModelGenerationStore((state) => state.sources.length);

  function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    const accepted: ModelGenerationSource[] = [];
    let firstError: string | null = null;

    for (const file of files) {
      const result = modelUploadSchema.safeParse(file);

      if (!result.success) {
        firstError =
          firstError ??
          result.error.issues[0]?.message ??
          "Invalid image file.";
        continue;
      }

      accepted.push(toSource(file));
    }

    if (accepted.length === 0) {
      setError(firstError ?? "No valid photos selected.");
      return;
    }

    const remaining = MODEL_GENERATION_MAX_SOURCE_PHOTOS - sourceCount;

    if (remaining <= 0) {
      for (const source of accepted) {
        if (source.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(source.previewUrl);
        }
      }
      setError(`You can upload up to ${MODEL_GENERATION_MAX_SOURCE_PHOTOS} photos.`);
      return;
    }

    if (accepted.length > remaining) {
      setError(
        `Only ${remaining} more photo${remaining === 1 ? "" : "s"} can be added.`,
      );
    } else {
      setError(firstError);
    }

    addSources(accepted);
  }

  function onInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
    event.target.value = "";
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    if (!canAddMore) {
      setError(`You can upload up to ${MODEL_GENERATION_MAX_SOURCE_PHOTOS} photos.`);
      return;
    }

    const files = event.dataTransfer.files;
    if (files.length > 0) {
      handleFiles(files);
    }
  }

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp,image/avif,image/jfif,.jfif"
      multiple
      className="hidden"
      onChange={onInputChange}
    />
  );

  if (variant === "add") {
    return (
      <div className={cn(className)}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!canAddMore}
          onClick={() => inputRef.current?.click()}
        >
          Add photos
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
          Drag and drop portrait photos
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Up to {MODEL_GENERATION_MAX_SOURCE_PHOTOS} photos of the same person —
          JPG, PNG, WebP, AVIF, or JFIF up to 10MB each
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

"use client";

import {
  memo,
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import type { UploadedModel } from "@/features/models/types";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { cn } from "@/lib/utils";

export const FlatLayProductSlot = memo(function FlatLayProductSlot() {
  const product = useFlatLayStore((state) => state.top.front);
  const setGarmentFront = useFlatLayStore((state) => state.setGarmentFront);
  const clearGarmentFront = useFlatLayStore((state) => state.clearGarmentFront);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onClear = useCallback(() => {
    clearGarmentFront("top");
  }, [clearGarmentFront]);

  function handleFile(file: File) {
    const result = modelUploadSchema.safeParse(file);

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid image file.");
      return;
    }

    setError(null);
    const uploaded: UploadedModel = {
      file,
      previewUrl: URL.createObjectURL(file),
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "image/jpeg",
    };
    setGarmentFront("top", {
      ...uploaded,
      confirmed: true,
    });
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
      <div
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        className={cn(
          "flex min-h-44 flex-col rounded-xl border bg-white p-3 transition-colors",
          product ? "border-border" : "border-dashed border-border",
          isDragging && "border-accent",
        )}
      >
        {product ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <div className="relative mx-auto aspect-[4/5] h-40 w-full max-w-[12rem] overflow-hidden rounded-lg bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.previewUrl}
                alt={product.fileName}
                className="h-full w-full object-contain"
              />
            </div>
            <p className="truncate text-xs text-foreground">{product.fileName}</p>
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
            <p className="mt-2 text-xs text-muted">JPG, PNG, or WebP</p>
          </div>
        )}
        {product ? (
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

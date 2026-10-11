"use client";

import { useRef, useState } from "react";
import { clothingUploadSchema } from "@/schemas/clothing/clothing-upload.schema";
import { CLOTHING_UPLOAD_HINT } from "@/features/studio/clothing-guardrails";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ReferenceClothingUploadZoneProps = {
  fullPage?: boolean;
};

export function ReferenceClothingUploadZone({
  fullPage = false,
}: ReferenceClothingUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uploadedClothing = useReferenceStore((state) => state.uploadedClothing);
  const setUploadedClothing = useReferenceStore(
    (state) => state.setUploadedClothing,
  );

  function handleFile(file: File) {
    const result = clothingUploadSchema.safeParse(file);

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid image file.");
      return;
    }

    setError(null);
    setUploadedClothing({
      file,
      previewUrl: URL.createObjectURL(file),
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "image/jpeg",
      confirmedTop: false,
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
      className={cn(
        fullPage && "flex w-full max-w-xl flex-col items-center justify-center",
      )}
    >
      <div
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        className={cn(
          "rounded-xl border border-dashed text-center transition-colors",
          fullPage ? "w-full px-6 py-12" : "px-4 py-6",
          isDragging
            ? "border-accent bg-hover"
            : "border-border bg-hover",
        )}
      >
        <p className="text-sm font-medium text-foreground">
          {uploadedClothing
            ? "Drop a new photo to replace this top"
            : "Drag and drop a photo of a top"}
        </p>
        <p className="mt-1 text-xs text-muted">
          {CLOTHING_UPLOAD_HINT}
        </p>
        <Button
          type="button"
          variant="secondary"
          size={fullPage ? "md" : "sm"}
          className="mt-4"
          onClick={() => inputRef.current?.click()}
        >
          {uploadedClothing ? "Replace photo" : "Browse files"}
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

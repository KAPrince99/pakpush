"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import type {
  GarmentKind,
  UploadedGarment,
} from "@/features/image-reference/types";
import type { UploadedModel } from "@/features/models/types";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { cn } from "@/lib/utils";

const SLOT_COPY: Record<GarmentKind, { label: string; confirm: string }> = {
  top: { label: "Top", confirm: "Use as a top" },
  bottom: { label: "Bottom", confirm: "Use as a bottom" },
};

type ImageReferenceGarmentSlotProps = {
  kind: GarmentKind;
};

export function ImageReferenceGarmentSlot({ kind }: ImageReferenceGarmentSlotProps) {
  const copy = SLOT_COPY[kind];
  const views = useImageReferenceStore((state) => state[kind]);
  const setGarmentFront = useImageReferenceStore(
    (state) => state.setGarmentFront,
  );
  const setGarmentBack = useImageReferenceStore((state) => state.setGarmentBack);
  const confirmGarment = useImageReferenceStore((state) => state.confirmGarment);
  const clearGarmentFront = useImageReferenceStore(
    (state) => state.clearGarmentFront,
  );
  const clearGarmentBack = useImageReferenceStore(
    (state) => state.clearGarmentBack,
  );

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{copy.label}</p>
      <div className="grid grid-cols-2 gap-2">
        <GarmentAngleBox
          label="Front"
          photo={views.front}
          onFile={(file) => {
            setGarmentFront(kind, {
              ...file,
              confirmed: false,
            });
          }}
          onClear={() => clearGarmentFront(kind)}
        />
        <GarmentAngleBox
          label="Back"
          optional
          photo={views.back}
          onFile={(file) => setGarmentBack(kind, file)}
          onClear={() => clearGarmentBack(kind)}
        />
      </div>
      {views.front && !views.front.confirmed ? (
        <Button type="button" size="sm" onClick={() => confirmGarment(kind)}>
          {copy.confirm}
        </Button>
      ) : null}
      {views.front?.confirmed ? (
        <p className="text-xs text-muted">Ready</p>
      ) : null}
    </div>
  );
}

function GarmentAngleBox({
  label,
  optional = false,
  photo,
  onFile,
  onClear,
}: {
  label: string;
  optional?: boolean;
  photo: UploadedGarment | UploadedModel | null;
  onFile: (file: UploadedModel) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File) {
    const result = modelUploadSchema.safeParse(file);

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid image file.");
      return;
    }

    setError(null);
    onFile({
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
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.previewUrl}
                alt={photo.fileName}
                className="h-full w-full object-contain"
              />
            </div>
            <p className="truncate text-xs text-foreground">{photo.fileName}</p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-foreground">Upload</p>
            <p className="mt-1 text-xs text-muted">
              {optional ? "Skip if you only have the front" : "JPG, PNG, or WebP"}
            </p>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            {photo ? "Replace" : "Browse"}
          </Button>
          {photo ? (
            <Button type="button" variant="ghost" size="sm" onClick={onClear}>
              Clear
            </Button>
          ) : null}
        </div>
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
}

"use client";

import {
  memo,
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudioSamplePhotosSheet } from "@/features/studio-shell/components/studio-sample-photos-sheet";
import { parseStudioUpload } from "@/features/studio-shell/parse-upload";
import {
  loadSamplePhotoAsUpload,
  type StudioSamplePhoto,
} from "@/features/studio-shell/sample-photos";
import type { UploadedModel } from "@/features/models/types";

export const StudioUploadTrigger = memo(function StudioUploadTrigger({
  label,
  ready = false,
  disabled = false,
  multiple = false,
  maxFiles,
  samples,
  onFiles,
}: {
  label: string;
  ready?: boolean;
  disabled?: boolean;
  multiple?: boolean;
  maxFiles?: number;
  samples?: readonly StudioSamplePhoto[];
  onFiles: (files: UploadedModel[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const remainingSlots =
    typeof maxFiles === "number" ? Math.max(maxFiles, 0) : multiple ? 4 : 1;
  const hasSamples = Boolean(samples && samples.length > 0);

  const handleFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      const accepted: UploadedModel[] = [];
      let firstError: string | null = null;

      for (const file of files) {
        const parsed = parseStudioUpload(file);

        if (!parsed.ok) {
          firstError = firstError ?? parsed.error;
          continue;
        }

        accepted.push(parsed.value);
      }

      if (accepted.length === 0) {
        setError(firstError ?? "No valid photos selected.");
        return;
      }

      const limited =
        typeof maxFiles === "number" && maxFiles > 0
          ? accepted.slice(0, maxFiles)
          : multiple
            ? accepted
            : accepted.slice(0, 1);

      for (const photo of accepted.slice(limited.length)) {
        if (photo.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(photo.previewUrl);
        }
      }

      if (accepted.length > limited.length) {
        setError(
          multiple
            ? `Only ${limited.length} photo${limited.length === 1 ? "" : "s"} can be added.`
            : "Only one photo can be uploaded.",
        );
      } else {
        setError(firstError);
      }

      onFiles(limited);
      setSheetOpen(false);
    },
    [maxFiles, multiple, onFiles],
  );

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
    event.target.value = "";
  }

  function openDevicePicker() {
    inputRef.current?.click();
  }

  async function onPickSample(sample: StudioSamplePhoto) {
    if (remainingSlots <= 0) {
      setError("No more photos can be added.");
      return;
    }

    const uploaded = await loadSamplePhotoAsUpload(sample);
    setError(null);
    onFiles([uploaded]);
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        className={
          ready
            ? "h-12 w-full justify-center gap-2 rounded-xl border-link bg-background text-sm hover:bg-hover"
            : "h-12 w-full justify-center gap-2 rounded-xl bg-background text-sm hover:bg-hover"
        }
        disabled={disabled}
        onClick={() => {
          if (hasSamples) {
            setSheetOpen(true);
            return;
          }
          openDevicePicker();
        }}
      >
        <span>{label}</span>
        {ready ? (
          <Check
            aria-hidden="true"
            strokeWidth={2.5}
            className="h-4 w-4 text-link"
          />
        ) : null}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/jfif,.jfif"
        multiple={multiple}
        className="hidden"
        disabled={disabled}
        onChange={onInputChange}
      />
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}
      {hasSamples ? (
        <StudioSamplePhotosSheet
          open={sheetOpen}
          samples={samples ?? []}
          disabled={disabled}
          remainingSlots={remainingSlots}
          title=""
          description=""
          onClose={() => setSheetOpen(false)}
          onPickSample={onPickSample}
          onPickDevice={() => {
            openDevicePicker();
          }}
        />
      ) : null}
    </div>
  );
});

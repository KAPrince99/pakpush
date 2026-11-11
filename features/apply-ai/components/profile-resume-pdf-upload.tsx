"use client";

import { useRef, useState } from "react";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { useParseApplyResumePdf } from "@/hooks/apply-ai/use-parse-apply-resume-pdf";
import { applyResumePdfSchema } from "@/schemas/apply-ai/resume-pdf.schema";
import { cn } from "@/lib/utils";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileResumePdfUpload({
  disabled = false,
  onParsed,
}: {
  disabled?: boolean;
  onParsed: (values: ApplyResumeFormValues) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const parsePdf = useParseApplyResumePdf();
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const isReading = parsePdf.isPending;
  const error =
    localError ??
    (parsePdf.error instanceof Error ? parsePdf.error.message : null);

  async function handleFile(file: File) {
    const parsed = applyResumePdfSchema.safeParse(file);

    if (!parsed.success) {
      setLocalError(parsed.error.issues[0]?.message ?? "Upload a PDF resume.");
      return;
    }

    setLocalError(null);
    parsePdf.reset();

    try {
      const values = await parsePdf.mutateAsync(parsed.data);
      onParsed(values);
    } catch (caught) {
      setLocalError(
        caught instanceof Error ? caught.message : "Unable to read that resume.",
      );
    }
  }

  function onInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    event.target.value = "";
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled || isReading) {
      return;
    }

    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  }

  return (
    <ApplyAiSection
      title={APPLY_AI_COPY.uploadTitle}
      description={APPLY_AI_COPY.uploadDescription}
    >
      <div
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        className={cn(
          "rounded-xl border border-dashed px-4 py-6 text-center transition-colors",
          isDragging
            ? "border-accent bg-hover"
            : "border-border bg-hover",
        )}
      >
        <p className="text-sm font-medium text-foreground">
          {isReading ? APPLY_AI_COPY.readingPdf : APPLY_AI_COPY.uploadPrompt}
        </p>
        <p className="mt-1 text-xs text-muted">
          PDF, up to 8MB
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={onInputChange}
          disabled={disabled || isReading}
        />
        <Button
          className="mt-4"
          variant="secondary"
          size="sm"
          disabled={disabled || isReading}
          onClick={() => inputRef.current?.click()}
        >
          <span className="inline-flex items-center gap-2">
            {isReading ? <PakpushSpinner tone="onSurface" /> : null}
            {isReading ? APPLY_AI_COPY.readingPdf : APPLY_AI_COPY.browsePdf}
          </span>
        </Button>
      </div>
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : parsePdf.isSuccess ? (
        <p className="text-sm text-muted">
          {APPLY_AI_COPY.filledFromPdf}
        </p>
      ) : null}
    </ApplyAiSection>
  );
}

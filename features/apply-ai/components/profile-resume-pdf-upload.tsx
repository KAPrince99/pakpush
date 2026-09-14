"use client";

import { useRef, useState } from "react";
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
            ? "border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-900"
            : "border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/50",
        )}
      >
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {isReading ? APPLY_AI_COPY.readingPdf : APPLY_AI_COPY.uploadPrompt}
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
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
          {isReading ? APPLY_AI_COPY.readingPdf : APPLY_AI_COPY.browsePdf}
        </Button>
      </div>
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : parsePdf.isSuccess ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {APPLY_AI_COPY.filledFromPdf}
        </p>
      ) : null}
    </ApplyAiSection>
  );
}

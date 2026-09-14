"use client";

import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";

function pdfObjectUrl(pdfBase64: string) {
  const binary = atob(pdfBase64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
}

export function ApplyAiCvPdf({ file }: { file: ApplyCvPdfResult }) {
  const url = useMemo(() => pdfObjectUrl(file.pdfBase64), [file.pdfBase64]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [url]);

  function downloadPdf() {
    const link = document.createElement("a");
    link.href = url;
    link.download = file.fileName;
    link.click();
  }

  return (
    <ApplyAiSection
      title={APPLY_AI_COPY.cvTitle}
      description={`${APPLY_AI_COPY.cvDescription} ${file.jobTitle} at ${file.company}.`}
      action={
        <Button type="button" variant="secondary" size="sm" onClick={downloadPdf}>
          {APPLY_AI_COPY.downloadPdf}
        </Button>
      }
    >
      <iframe
        title={file.fileName}
        src={url}
        className="h-[80vh] w-full rounded-lg border border-zinc-200 bg-white dark:border-zinc-800"
      />
    </ApplyAiSection>
  );
}

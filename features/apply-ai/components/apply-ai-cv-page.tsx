"use client";

import { Button } from "@/components/ui/button";
import { ApplyAiCvPdf } from "@/features/apply-ai/components/apply-ai-cv-pdf";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { useApplyCv } from "@/hooks/apply-ai/use-apply-cv";

export function ApplyAiCvPage({ cvId }: { cvId: string }) {
  const cvQuery = useApplyCv(cvId);

  if (cvQuery.isPending) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.cvsTitle}
        description={APPLY_AI_COPY.cvsDescription}
      >
        <div className="h-48 animate-pulse rounded-xl border border-border bg-surface" />
      </ApplyAiShell>
    );
  }

  if (cvQuery.isError) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.cvsTitle}
        description={APPLY_AI_COPY.cvsDescription}
      >
        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm text-muted">
            {APPLY_AI_COPY.cvsLoadError}
          </p>
          <Button className="mt-4" onClick={() => cvQuery.refetch()}>
            {APPLY_AI_COPY.tryAgain}
          </Button>
        </div>
      </ApplyAiShell>
    );
  }

  const cv = cvQuery.data;

  if (!cv) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.cvsTitle}
        description={APPLY_AI_COPY.cvsDescription}
      >
        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm text-muted">
            {APPLY_AI_COPY.cvNotFound}
          </p>
        </div>
      </ApplyAiShell>
    );
  }

  return (
    <ApplyAiShell
      title={cv.jobTitle}
      description={`${cv.company} · ${new Date(cv.createdAt).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })}`}
    >
      <ApplyAiCvPdf
        file={{
          id: cv.id,
          fileName: cv.fileName,
          pdfBase64: cv.pdfBase64,
          jobTitle: cv.jobTitle,
          company: cv.company,
        }}
      />
    </ApplyAiShell>
  );
}

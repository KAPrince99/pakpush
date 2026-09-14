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
        <div className="h-48 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
      </ApplyAiShell>
    );
  }

  if (cvQuery.isError) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.cvsTitle}
        description={APPLY_AI_COPY.cvsDescription}
      >
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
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
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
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

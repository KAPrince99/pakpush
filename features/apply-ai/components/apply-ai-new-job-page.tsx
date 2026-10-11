"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ApplyAiCvPdf } from "@/features/apply-ai/components/apply-ai-cv-pdf";
import { ApplyAiNewJobForm } from "@/features/apply-ai/components/apply-ai-new-job-form";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { APP_ROUTES, applyAiCvPath } from "@/features/auth/constants";
import { useApplyProfile } from "@/hooks/apply-ai/use-apply-profile";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";

export function ApplyAiNewJobPage() {
  const profileQuery = useApplyProfile();
  const [cvFile, setCvFile] = useState<ApplyCvPdfResult | null>(null);

  if (profileQuery.isPending) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.newJobTitle}
        description={APPLY_AI_COPY.newJobDescription}
      >
        <div className="h-48 animate-pulse rounded-xl border border-border bg-surface" />
      </ApplyAiShell>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.newJobTitle}
        description={APPLY_AI_COPY.newJobDescription}
      >
        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm text-muted">
            {APPLY_AI_COPY.profileLoadError}
          </p>
          <Button className="mt-4" onClick={() => profileQuery.refetch()}>
            {APPLY_AI_COPY.tryAgain}
          </Button>
        </div>
      </ApplyAiShell>
    );
  }

  if (!profileQuery.data.resume) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.newJobTitle}
        description={APPLY_AI_COPY.newJobDescription}
      >
        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm text-muted">
            {APPLY_AI_COPY.needResume}
          </p>
          <Link href={APP_ROUTES.applyAiProfile} className="mt-4 inline-flex">
            <Button>{APPLY_AI_COPY.goToProfile}</Button>
          </Link>
        </div>
      </ApplyAiShell>
    );
  }

  return (
    <ApplyAiShell
      title={APPLY_AI_COPY.newJobTitle}
      description={APPLY_AI_COPY.newJobDescription}
    >
      <div className="space-y-6">
        <ApplyAiNewJobForm onCreated={setCvFile} />
        {cvFile ? (
          <div className="space-y-3">
            <ApplyAiCvPdf file={cvFile} />
            {cvFile.id ? (
              <p className="text-sm text-muted">
                {APPLY_AI_COPY.savedToCvs}{" "}
                <Link
                  href={applyAiCvPath(cvFile.id)}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {APPLY_AI_COPY.openInCvs}
                </Link>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </ApplyAiShell>
  );
}

"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApplyAiAnalysisPanel } from "@/features/apply-ai/components/apply-ai-analysis-panel";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { APPLY_APPLICATION_STATUS_LABELS } from "@/features/apply-ai/labels";
import { Badge } from "@/components/ui/badge";
import { useAnalyzeApplyApplication } from "@/hooks/apply-ai/use-analyze-apply-application";
import { useApplyApplication } from "@/hooks/apply-ai/use-apply-application";

export function ApplyAiApplicationPage({
  applicationId,
}: {
  applicationId: string;
}) {
  const applicationQuery = useApplyApplication(applicationId);
  const analyze = useAnalyzeApplyApplication();
  const workspace = applicationQuery.data;

  if (applicationQuery.isPending) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.applicationsTitle}
        description={APPLY_AI_COPY.applicationsDescription}
      >
        <div className="h-64 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
      </ApplyAiShell>
    );
  }

  if (applicationQuery.isError || workspace === undefined) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.applicationsTitle}
        description={APPLY_AI_COPY.applicationsDescription}
      >
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Unable to load this application.
          </p>
          <Button className="mt-4" onClick={() => applicationQuery.refetch()}>
            Try again
          </Button>
        </div>
      </ApplyAiShell>
    );
  }

  if (workspace === null) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.applicationsTitle}
        description={APPLY_AI_COPY.applicationsDescription}
      >
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Application not found.
        </p>
      </ApplyAiShell>
    );
  }

  const analyzeError =
    analyze.error instanceof Error ? analyze.error.message : null;

  return (
    <ApplyAiShell
      title={workspace.job.title}
      description={`${workspace.job.company}${workspace.job.location ? ` · ${workspace.job.location}` : ""}`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{APPLY_APPLICATION_STATUS_LABELS[workspace.status]}</Badge>
          {workspace.job.url ? (
            <a
              href={workspace.job.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-[var(--landing-accent)]"
            >
              View posting
            </a>
          ) : null}
        </div>

        {workspace.analysis ? (
          <ApplyAiAnalysisPanel content={workspace.analysis.content} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Job analysis</CardTitle>
              <CardDescription>
                {analyze.isPending
                  ? APPLY_AI_COPY.analyzing
                  : APPLY_AI_COPY.analysisFailed}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {analyzeError ? (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {analyzeError}
                </p>
              ) : null}
              <Button
                onClick={() => analyze.mutate(applicationId)}
                disabled={analyze.isPending}
              >
                {analyze.isPending
                  ? APPLY_AI_COPY.analyzing
                  : APPLY_AI_COPY.retryAnalysis}
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{APPLY_AI_COPY.jobDescription}</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-6 text-zinc-700 dark:text-zinc-300">
              {workspace.job.description}
            </pre>
          </CardContent>
        </Card>
      </div>
    </ApplyAiShell>
  );
}

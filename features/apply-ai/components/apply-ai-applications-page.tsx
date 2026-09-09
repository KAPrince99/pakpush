"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { APPLY_APPLICATION_STATUS_LABELS } from "@/features/apply-ai/labels";
import {
  APP_ROUTES,
  applyAiApplicationPath,
} from "@/features/auth/constants";
import { useApplyApplications } from "@/hooks/apply-ai/use-apply-applications";

export function ApplyAiApplicationsPage() {
  const applicationsQuery = useApplyApplications();

  return (
    <ApplyAiShell
      title={APPLY_AI_COPY.applicationsTitle}
      description={APPLY_AI_COPY.applicationsDescription}
    >
      <div className="space-y-6">
        <div className="flex justify-end">
          <Link href={APP_ROUTES.applyAiApplicationNew}>
            <Button>{APPLY_AI_COPY.newApplication}</Button>
          </Link>
        </div>

        {applicationsQuery.isPending ? (
          <div className="h-40 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
        ) : applicationsQuery.isError ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Unable to load applications.
            </p>
            <Button className="mt-4" onClick={() => applicationsQuery.refetch()}>
              Try again
            </Button>
          </div>
        ) : applicationsQuery.data?.length ? (
          <ul className="space-y-3">
            {applicationsQuery.data.map((application) => (
              <li key={application.id}>
                <Link
                  href={applyAiApplicationPath(application.id)}
                  className="block rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                        {application.title}
                      </p>
                      <p className="truncate text-sm text-zinc-600 dark:text-zinc-400">
                        {application.company}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge>
                        {APPLY_APPLICATION_STATUS_LABELS[application.status]}
                      </Badge>
                      <Badge>
                        {application.hasAnalysis
                          ? APPLY_AI_COPY.analyzed
                          : APPLY_AI_COPY.pendingAnalysis}
                      </Badge>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-950">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {APPLY_AI_COPY.recentApplications}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              {APPLY_AI_COPY.applicationsEmpty}
            </p>
            <Link href={APP_ROUTES.applyAiApplicationNew} className="mt-6">
              <Button>{APPLY_AI_COPY.newApplication}</Button>
            </Link>
          </div>
        )}
      </div>
    </ApplyAiShell>
  );
}

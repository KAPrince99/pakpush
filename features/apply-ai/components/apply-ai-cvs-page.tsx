"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { APP_ROUTES, applyAiCvPath } from "@/features/auth/constants";
import { useApplyCvs } from "@/hooks/apply-ai/use-apply-cvs";
import type { ApplyCvListItem } from "@/types/apply-ai";

function formatCvDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function ApplyAiCvList({ items }: { items: ApplyCvListItem[] }) {
  return (
    <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={applyAiCvPath(item.id)}
            className="flex flex-col gap-1 px-4 py-4 transition-colors hover:bg-zinc-50 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-zinc-900"
          >
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {item.jobTitle}
              </p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{item.company}</p>
            </div>
            <time
              dateTime={item.createdAt}
              className="text-xs text-zinc-500 dark:text-zinc-500"
            >
              {formatCvDate(item.createdAt)}
            </time>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ApplyAiCvsPage() {
  const cvsQuery = useApplyCvs();

  if (cvsQuery.isPending) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.cvsTitle}
        description={APPLY_AI_COPY.cvsDescription}
      >
        <div className="h-48 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
      </ApplyAiShell>
    );
  }

  if (cvsQuery.isError) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.cvsTitle}
        description={APPLY_AI_COPY.cvsDescription}
      >
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {APPLY_AI_COPY.cvsLoadError}
          </p>
          <Button className="mt-4" onClick={() => cvsQuery.refetch()}>
            {APPLY_AI_COPY.tryAgain}
          </Button>
        </div>
      </ApplyAiShell>
    );
  }

  const items = cvsQuery.data ?? [];

  return (
    <ApplyAiShell
      title={APPLY_AI_COPY.cvsTitle}
      description={APPLY_AI_COPY.cvsDescription}
    >
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {APPLY_AI_COPY.cvsEmpty}
          </p>
          <Link href={APP_ROUTES.applyAi} className="mt-4 inline-flex">
            <Button>{APPLY_AI_COPY.goToNewJob}</Button>
          </Link>
        </div>
      ) : (
        <ApplyAiCvList items={items} />
      )}
    </ApplyAiShell>
  );
}

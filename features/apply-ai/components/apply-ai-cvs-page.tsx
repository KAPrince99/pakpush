"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { APP_ROUTES, applyAiCvPath } from "@/features/auth/constants";
import { useApplyCvs } from "@/hooks/apply-ai/use-apply-cvs";
import { useDeleteApplyCv } from "@/hooks/apply-ai/use-delete-apply-cv";
import type { ApplyCvListItem } from "@/types/apply-ai";

function formatCvDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function ApplyAiDeleteCvDialog({
  item,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: {
  item: ApplyCvListItem;
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-cv-title"
      onClick={() => {
        if (!isDeleting) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-950"
      >
        <h2
          id="delete-cv-title"
          className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
        >
          {APPLY_AI_COPY.deleteCvConfirmTitle}
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {item.jobTitle} at {item.company}. {APPLY_AI_COPY.deleteCvConfirm}
        </p>
        {error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={isDeleting}>
            {APPLY_AI_COPY.cancel}
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isDeleting}
            className="bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
          >
            {isDeleting ? APPLY_AI_COPY.deletingCv : APPLY_AI_COPY.deleteCv}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ApplyAiCvList({ items }: { items: ApplyCvListItem[] }) {
  const deleteCv = useDeleteApplyCv();
  const [pending, setPending] = useState<ApplyCvListItem | null>(null);

  const deleteError = deleteCv.isError
    ? deleteCv.error instanceof Error
      ? deleteCv.error.message
      : APPLY_AI_COPY.deleteCvError
    : null;

  return (
    <>
      <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-3 px-4 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-900"
          >
            <Link
              href={applyAiCvPath(item.id)}
              className="min-w-0 flex-1"
            >
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {item.jobTitle}
              </p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {item.company}
              </p>
              <time
                dateTime={item.createdAt}
                className="mt-1 block text-xs text-zinc-500 sm:hidden dark:text-zinc-500"
              >
                {formatCvDate(item.createdAt)}
              </time>
            </Link>
            <div className="flex shrink-0 items-center gap-3">
              <time
                dateTime={item.createdAt}
                className="hidden text-xs text-zinc-500 sm:block dark:text-zinc-500"
              >
                {formatCvDate(item.createdAt)}
              </time>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete CV for ${item.jobTitle} at ${item.company}`}
                onClick={() => {
                  deleteCv.reset();
                  setPending(item);
                }}
              >
                {APPLY_AI_COPY.deleteCv}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {pending ? (
        <ApplyAiDeleteCvDialog
          item={pending}
          isDeleting={deleteCv.isPending}
          error={deleteError}
          onCancel={() => {
            if (!deleteCv.isPending) {
              deleteCv.reset();
              setPending(null);
            }
          }}
          onConfirm={() => {
            deleteCv.mutate(pending.id, {
              onSuccess: () => setPending(null),
            });
          }}
        />
      ) : null}
    </>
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

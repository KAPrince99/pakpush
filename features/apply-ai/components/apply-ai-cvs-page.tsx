"use client";

import { useState } from "react";
import Link from "next/link";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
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
        className="w-full max-w-sm rounded-2xl border border-border bg-elevated p-6 shadow-xl"
      >
        <h2
          id="delete-cv-title"
          className="text-base font-semibold text-foreground"
        >
          {APPLY_AI_COPY.deleteCvConfirmTitle}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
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
            <span className="inline-flex items-center gap-2">
              {isDeleting ? <PakpushSpinner /> : null}
              {isDeleting ? APPLY_AI_COPY.deletingCv : APPLY_AI_COPY.deleteCv}
            </span>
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
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-3 px-4 py-4 hover:bg-hover"
          >
            <Link
              href={applyAiCvPath(item.id)}
              className="min-w-0 flex-1"
            >
              <p className="text-sm font-medium text-foreground">
                {item.jobTitle}
              </p>
              <p className="text-sm text-muted">
                {item.company}
              </p>
              <time
                dateTime={item.createdAt}
                className="mt-1 block text-xs text-muted sm:hidden"
              >
                {formatCvDate(item.createdAt)}
              </time>
            </Link>
            <div className="flex shrink-0 items-center gap-3">
              <time
                dateTime={item.createdAt}
                className="hidden text-xs text-muted sm:block"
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
        <div className="h-48 animate-pulse rounded-xl border border-border bg-surface" />
      </ApplyAiShell>
    );
  }

  if (cvsQuery.isError) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.cvsTitle}
        description={APPLY_AI_COPY.cvsDescription}
      >
        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm text-muted">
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
        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm text-muted">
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

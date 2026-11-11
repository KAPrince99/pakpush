"use client";

import { useMemo, useState } from "react";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { arrivalClass } from "@/features/apps/arrival";
import {
  FREE_MONTHLY_CREDITS,
  USER_PLAN_LABELS,
  type UsagePeriod,
} from "@/features/usage/constants";
import {
  formatHistoryCredits,
  groupUsageHistoryByMonthWeek,
  groupUsageHistoryByWeekday,
  type UsageHistoryGroup,
} from "@/features/usage/history-groups";
import { useUsageSummary } from "@/hooks/usage/use-usage-summary";
import { cn } from "@/lib/utils";

function PeriodToggle({
  value,
  onChange,
}: {
  value: UsagePeriod;
  onChange: (period: UsagePeriod) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Usage period"
      className="inline-flex rounded-lg border border-border bg-hover/40 p-0.5"
    >
      {(
        [
          { id: "week", label: "This week" },
          { id: "month", label: "This month" },
        ] as const
      ).map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition-colors",
              selected
                ? "bg-white font-medium text-foreground shadow-sm"
                : "text-muted hover:text-foreground",
            )}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function HistoryAccordion({ groups }: { groups: UsageHistoryGroup[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-muted">
        No generation activity in this period yet.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border border-y border-border">
      {groups.map((group) => {
        const open = openId === group.id;
        const panelId = `usage-history-${group.id}`;

        return (
          <li key={group.id}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              className="flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:bg-hover/40"
              onClick={() => {
                setOpenId((current) =>
                  current === group.id ? null : group.id,
                );
              }}
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  {group.label}
                </span>
                <span className="mt-0.5 block text-xs text-muted">
                  {group.items.length === 0
                    ? "No activity"
                    : `${group.items.length} entr${
                        group.items.length === 1 ? "y" : "ies"
                      }`}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <span className="text-sm font-medium tabular-nums text-foreground">
                  {group.spent} credit{group.spent === 1 ? "" : "s"}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "text-muted transition-transform",
                    open ? "rotate-180" : "rotate-0",
                  )}
                >
                  ▾
                </span>
              </span>
            </button>

            {open ? (
              <div id={panelId} className="pb-3 pl-1">
                {group.items.length === 0 ? (
                  <p className="text-sm text-muted">Nothing recorded.</p>
                ) : (
                  <ul className="space-y-2 border-l border-border pl-3">
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {item.studio}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            {item.timeLabel} UTC
                          </p>
                        </div>
                        <p className="shrink-0 text-sm tabular-nums text-foreground">
                          {formatHistoryCredits(item)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function UsageView() {
  const [period, setPeriod] = useState<UsagePeriod>("week");
  const summaryQuery = useUsageSummary(period);

  const summary = summaryQuery.data;
  const isPro = summary?.plan === "pro";
  const spentInPeriod = summary?.spentInPeriod ?? 0;

  const historyGroups = useMemo(() => {
    if (!summary) {
      return [];
    }

    if (period === "week") {
      return groupUsageHistoryByWeekday(summary.entries);
    }

    return groupUsageHistoryByMonthWeek(
      summary.entries,
      new Date(summary.from),
      new Date(summary.to),
    );
  }, [period, summary]);

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white">
      <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <div className={arrivalClass(1)}>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Usage
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {isPro
              ? "Pro plan — generations are unlimited. Failed images are not charged."
              : `Free plan — ${FREE_MONTHLY_CREDITS} credits each month (UTC), then resets to ${FREE_MONTHLY_CREDITS}. Flat Lay is 2 credits per successful image; On-Model and Image Reference are 3. Failed images are not charged.`}
          </p>
        </div>

        <div className={`mt-8 space-y-8 ${arrivalClass(2)}`}>
          {summaryQuery.isError ? (
            <p className="text-sm text-red-600">
              Couldn&apos;t load usage.{" "}
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() => {
                  void summaryQuery.refetch();
                }}
              >
                Retry
              </button>
            </p>
          ) : summaryQuery.isPending && !summary ? (
            <div
              className="space-y-4"
              aria-busy="true"
              aria-label="Loading usage"
            >
              <div className="h-28 animate-pulse rounded-lg bg-hover" />
              <div className="h-56 animate-pulse rounded-lg bg-hover" />
            </div>
          ) : (
            <>
              <section className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div>
                  <p className="text-sm text-muted">
                    Plan ·{" "}
                    {summary
                      ? USER_PLAN_LABELS[summary.plan]
                      : USER_PLAN_LABELS.free}
                  </p>
                  {isPro ? (
                    <>
                      <p className="mt-1 text-4xl font-semibold tracking-tight text-foreground">
                        Unlimited
                      </p>
                      <p className="mt-2 text-sm text-muted">
                        Credit checks are skipped on Pro.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-1 text-4xl font-semibold tracking-tight text-foreground tabular-nums">
                        {summary?.wallet.balance ?? 0}
                      </p>
                      <p className="mt-2 text-sm text-muted">
                        {summary
                          ? `${spentInPeriod} credit${
                              spentInPeriod === 1 ? "" : "s"
                            } used ${period === "week" ? "this week" : "this month"} · resets to ${FREE_MONTHLY_CREDITS} each month (UTC)`
                          : null}
                      </p>
                    </>
                  )}
                </div>
                <PeriodToggle
                  value={period}
                  onChange={(next) => {
                    setPeriod(next);
                  }}
                />
              </section>

              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-sm font-medium text-foreground">
                    History
                  </h2>
                  {summaryQuery.isFetching ? (
                    <span
                      role="status"
                      aria-label="Updating"
                      className="inline-flex items-center"
                    >
                      <PakpushSpinner tone="onSurface" />
                    </span>
                  ) : null}
                </div>

                <HistoryAccordion
                  key={period}
                  groups={historyGroups}
                />
              </section>
            </>
          )}
        </div>

        {summaryQuery.isError ? null : (
          <div className={`mt-10 ${arrivalClass(3)}`}>
            <Button
              type="button"
              variant="secondary"
              disabled={summaryQuery.isFetching}
              onClick={() => {
                void summaryQuery.refetch();
              }}
            >
              <span className="inline-flex items-center gap-2">
                {summaryQuery.isFetching ? (
                  <PakpushSpinner tone="onSurface" />
                ) : null}
                Refresh
              </span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

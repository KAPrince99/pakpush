"use client";

import posthog from "posthog-js";
import { useState } from "react";
import { Rocket } from "lucide-react";
import { USER_PLAN_LABELS } from "@/features/usage/constants";
import { UpgradeCreditsModal } from "@/features/usage/components/upgrade-credits-modal";
import { useUsageSummary } from "@/hooks/usage/use-usage-summary";
import { cn } from "@/lib/utils";

export function HeaderPlanCredits({ className }: { className?: string }) {
  const summaryQuery = useUsageSummary("month");
  const summary = summaryQuery.data;
  const isPro = summary?.plan === "pro";
  const showUpgrade = Boolean(summary) && !isPro && !summaryQuery.isError;
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const label = !summary
    ? null
    : isPro
      ? `${USER_PLAN_LABELS.pro}. Unlimited`
      : `${summary.wallet.balance} Credits`;

  return (
    <div className={cn("flex min-w-0 items-center gap-1.5 sm:gap-2", className)}>
      <span
        className="inline-flex max-w-[10.5rem] items-center truncate rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium text-foreground sm:max-w-none sm:px-2.5 sm:text-sm"
        aria-label={
          label ? `Usage, ${label}` : "Usage, loading plan and credits"
        }
      >
        {summaryQuery.isPending && !summary ? (
          <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-hover sm:w-24" />
        ) : summaryQuery.isError ? (
          <span className="text-muted">Usage</span>
        ) : (
          <span className="tabular-nums">{label}</span>
        )}
      </span>

      {showUpgrade ? (
        <button
          type="button"
          className="header-upgrade inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white transition hover:bg-link-hover"
          onClick={() => {
            posthog.capture("upgrade_credits_opened");
            setUpgradeOpen(true);
          }}
        >
          <Rocket aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
          Upgrade
        </button>
      ) : null}

      <UpgradeCreditsModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
      />
    </div>
  );
}

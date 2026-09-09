"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { APP_ROUTES } from "@/features/auth/constants";
import { useApplyProfile } from "@/hooks/apply-ai/use-apply-profile";
import type { ApplyProfile } from "@/types/apply-ai";

const EMPTY_STATS = [
  { label: "Applications", value: "0" },
  { label: "This week", value: "0" },
  { label: "Interviews", value: "0" },
  { label: "Average fit", value: "—" },
] as const;

function ApplyAiDashboardSkeleton() {
  return (
    <ApplyAiShell
      title={APPLY_AI_COPY.dashboardTitle}
      description={APPLY_AI_COPY.dashboardDescription}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {EMPTY_STATS.map((stat) => (
          <div
            key={stat.label}
            className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
          />
        ))}
      </div>
    </ApplyAiShell>
  );
}

function ProfileSummaryCard({ profile }: { profile: ApplyProfile }) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{profile.full_name ?? "Master profile"}</CardTitle>
          <CardDescription>
            {profile.headline ?? "Your saved experience is ready to use."}
          </CardDescription>
        </div>
        <Link href={APP_ROUTES.applyAiProfile}>
          <Button variant="secondary" size="sm">
            {APPLY_AI_COPY.editProfile}
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Badge>{profile.skills.length} skills</Badge>
        <Badge>{profile.experiences.length} roles</Badge>
        <Badge>{profile.projects.length} projects</Badge>
        <Badge>{profile.education.length} education</Badge>
      </CardContent>
    </Card>
  );
}

export function ApplyAiPage() {
  const profileQuery = useApplyProfile();

  if (profileQuery.isPending) {
    return <ApplyAiDashboardSkeleton />;
  }

  if (profileQuery.isError) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.dashboardTitle}
        description={APPLY_AI_COPY.dashboardDescription}
      >
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Unable to load ApplyAI.
          </p>
          <Button className="mt-4" onClick={() => profileQuery.refetch()}>
            Try again
          </Button>
        </div>
      </ApplyAiShell>
    );
  }

  const profile = profileQuery.data?.profile ?? null;

  return (
    <ApplyAiShell
      title={APPLY_AI_COPY.dashboardTitle}
      description={APPLY_AI_COPY.dashboardDescription}
    >
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EMPTY_STATS.map((stat) => (
            <Card key={stat.label}>
              <CardHeader className="p-4">
                <CardDescription>{stat.label}</CardDescription>
                <p className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {stat.value}
                </p>
              </CardHeader>
            </Card>
          ))}
        </div>

        {profile ? (
          <ProfileSummaryCard profile={profile} />
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-950">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {APPLY_AI_COPY.emptyTitle}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              {APPLY_AI_COPY.emptyDescription}
            </p>
            <Link href={APP_ROUTES.applyAiProfile} className="mt-6">
              <Button>{APPLY_AI_COPY.emptyCta}</Button>
            </Link>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Recent applications</CardTitle>
            <CardDescription>{APPLY_AI_COPY.applicationsEmpty}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </ApplyAiShell>
  );
}

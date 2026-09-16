"use client";

import { Button } from "@/components/ui/button";
import { ApplyAiProfileForm } from "@/features/apply-ai/components/apply-ai-profile-form";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { toApplyResumeFormValues } from "@/features/apply-ai/to-form-values";
import { useApplyProfile } from "@/hooks/apply-ai/use-apply-profile";

export function ApplyAiProfilePage() {
  const profileQuery = useApplyProfile();

  if (profileQuery.isPending) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.profileTitle}
        description={APPLY_AI_COPY.profileDescription}
      >
        <div className="h-48 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
      </ApplyAiShell>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <ApplyAiShell
        title={APPLY_AI_COPY.profileTitle}
        description={APPLY_AI_COPY.profileDescription}
      >
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {APPLY_AI_COPY.profileLoadError}
          </p>
          <Button className="mt-4" onClick={() => profileQuery.refetch()}>
            {APPLY_AI_COPY.tryAgain}
          </Button>
        </div>
      </ApplyAiShell>
    );
  }

  const defaultValues = toApplyResumeFormValues(
    profileQuery.data.resume,
    profileQuery.data.defaults,
  );

  return (
    <ApplyAiShell
      title={APPLY_AI_COPY.profileTitle}
      description={APPLY_AI_COPY.profileDescription}
    >
      <ApplyAiProfileForm
        key={
          profileQuery.data.resume
            ? `saved-${profileQuery.dataUpdatedAt}`
            : "new"
        }
        defaultValues={defaultValues}
      />
    </ApplyAiShell>
  );
}

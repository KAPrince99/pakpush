"use client";

import { Button } from "@/components/ui/button";
import { ApplyAiProfileForm } from "@/features/apply-ai/components/apply-ai-profile-form";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { toApplyResumeFormValues } from "@/features/apply-ai/to-form-values";
import { useApplyProfile } from "@/hooks/apply-ai/use-apply-profile";

export function ApplyAiProfilePage() {
  const { data, isPending, isError, refetch, dataUpdatedAt } =
    useApplyProfile();

  return (
    <ApplyAiShell
      title={APPLY_AI_COPY.profileTitle}
      description={APPLY_AI_COPY.profileDescription}
    >
      {isPending && (
        <div className="h-48 animate-pulse rounded-xl border border-border bg-surface" />
      )}

      {isError || !data ? (
        !isPending && (
          <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
            <p className="text-sm text-muted">
              {APPLY_AI_COPY.profileLoadError}
            </p>
            <Button className="mt-4" onClick={() => refetch()}>
              {APPLY_AI_COPY.tryAgain}
            </Button>
          </div>
        )
      ) : (
        <ApplyAiProfileForm
          key={data.resume ? `saved-${dataUpdatedAt}` : "new"}
          defaultValues={toApplyResumeFormValues(data.resume, data.defaults)}
        />
      )}
    </ApplyAiShell>
  );
}
